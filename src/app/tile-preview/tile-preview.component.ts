import { Component, ChangeDetectionStrategy, ElementRef, OnDestroy, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import videojs from 'video.js';
import { TilePreviewService } from '../services/tile-preview.service';
import { VideoService } from '../services/video.service';
import { ProgressService } from '../services/progress.service';
import { NavigationService } from '../services/navigation.service';
import { episodeLabel } from '../utils/episodes';
import { durationSeconds, formatDuration, formatResolution } from '../utils/format';

import * as Interfaces from '../interfaces';

type Player = ReturnType<typeof videojs>;

const MARGIN = 12;

/**
 * Floating preview of the hovered tile: muted video that fills the 16:9 area (no black bars),
 * with title, details and actions on a translucent layer over the video.
 * Rendered once in the app root, positioned over the tile.
 */
@Component({
  selector: 'app-tile-preview',
  imports: [],
  templateUrl: './tile-preview.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './tile-preview.component.scss'
})
export class TilePreviewComponent implements OnDestroy {
  readonly formatDuration = formatDuration;
  readonly formatResolution = formatResolution;
  readonly episodeLabel = episodeLabel;

  readonly preview = inject(TilePreviewService);
  readonly videoService = inject(VideoService);
  readonly progress = inject(ProgressService);
  private readonly nav = inject(NavigationService);

  private readonly mediaRef = viewChild<ElementRef<HTMLElement>>('media');

  /** Video is actually playing (thumbnail can go). */
  readonly playing = signal(false);
  /** Actual muted state of the player (mirrored from video.js, drives the icon). */
  readonly muted = signal(true);

  /** Title and description are shown instead of the video. */
  readonly infoOpen = signal(false);

  /** User turned the sound on: next previews start with sound too. */
  private wantsSound: boolean = false;

  /** Card size and position: 1.5x the tile, centered on it, kept inside the window. */
  readonly box = computed(() => {
    const anchor = this.preview.anchor();
    if (!anchor) return null;

    const width = Math.min(Math.max(anchor.width * 1.5, 400), 550, window.innerWidth - 2 * MARGIN);
    const mediaHeight = width * 9 / 16;
    const left = clamp(anchor.left + anchor.width / 2 - width / 2, MARGIN, window.innerWidth - width - MARGIN);
    const top = clamp(anchor.top + anchor.height / 2 - mediaHeight / 2, MARGIN,
      window.innerHeight - mediaHeight - MARGIN);
    return { width, left, top };
  });

  /** Watched share of the previewed video in percent (0 = not started). */
  readonly watchedPercent = computed(() => {
    const video = this.preview.video();
    const saved = video && this.progress.positions()[video.key];
    if (!saved) return 0;
    return saved.completed ? 100 : Math.min(100, saved.position / (durationSeconds(video.duration) || Infinity) * 100);
  });

  private player?: Player;

  constructor() {
    // (re)create the player whenever another video is previewed
    effect(() => {
      const video = this.preview.video();
      const media = this.mediaRef()?.nativeElement;
      untracked(() => {
        this.disposePlayer();
        if (video && media) this.createPlayer(video, media);
      });
    });

    // every preview starts with the video, not the info
    effect(() => {
      const video = this.preview.video();
      untracked(() => {
        this.infoOpen.set(false);
        if (video) this.progress.load([video.key]);
      });
    });
  }

  /** Shows title + description instead of the video (pauses it meanwhile), or back to the video. */
  toggleInfo(): void {
    const open = !this.infoOpen();
    this.infoOpen.set(open);
    if (open) {
      this.player?.pause();
    } else {
      this.player?.play()?.catch(() => { });
    }
  }

  play(video: Interfaces.Video): void {
    this.preview.close();
    this.nav.watch(video.key);
  }

  openSeries(video: Interfaces.Video): void {
    if (!video.series) return;
    this.preview.close();
    this.nav.series(video.series);
  }

  toggleMute(): void {
    const player = this.player;
    if (!player) return;

    // the icon mirrors the player (see createPlayer); video.js queues the call until its tech is ready
    const mute = !this.muted();
    this.wantsSound = !mute;
    if (!mute && (player.volume() ?? 0) < 0.05) player.volume(0.5);
    player.muted(mute);
  }

  /** Player on an own <video> element, so Angular and video.js never fight over the DOM. */
  private createPlayer(video: Interfaces.Video, media: HTMLElement): void {
    const element = document.createElement('video');
    element.className = 'video-js';
    element.setAttribute('playsinline', '');
    media.appendChild(element);

    this.playing.set(false);
    // no `autoplay: 'muted'`: video.js would mute again on load and undo the user's click
    const player = videojs(element, {
      controls: false,
      muted: !this.wantsSound,
      loop: true,
      fill: true,
      preload: 'auto',
      disablePictureInPicture: true,
      sources: [{ src: video.hls_url, type: 'application/x-mpegURL' }]
    });
    this.player = player;
    // player.muted() reports false until the tech is ready, so start from the requested state
    this.muted.set(!this.wantsSound);

    player.ready(() => this.muted.set(!!player.muted()));
    player.on('volumechange', () => this.muted.set(!!player.muted()));
    player.on('playing', () => this.playing.set(true));
    player.one('loadedmetadata', () => this.startPlayback(player));
  }

  /** Plays with sound if the user wants it; if the browser refuses that, plays muted. */
  private startPlayback(player: Player): void {
    if (this.infoOpen()) return; // info was opened while loading; toggling back starts it
    if (!player.muted()) player.volume(0.5);
    const attempt = player.play();
    attempt?.catch(() => {
      if (player.isDisposed() || player.muted()) return;
      player.muted(true);
      player.play()?.catch(() => { });
    });
  }

  private disposePlayer(): void {
    this.player?.dispose();
    this.player = undefined;
    this.playing.set(false);
  }

  ngOnDestroy(): void {
    this.disposePlayer();
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}
