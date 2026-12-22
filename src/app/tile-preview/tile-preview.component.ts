import { Component, ChangeDetectionStrategy, ElementRef, OnDestroy, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import videojs from 'video.js';
import { TilePreviewService } from '../services/tile-preview.service';
import { VideoService } from '../services/video.service';
import { ProgressService } from '../services/progress.service';
import { VolumeService } from '../services/volume.service';
import { SettingsService } from '../services/settings.service';
import { NavigationService } from '../services/navigation.service';
import { episodeLabel } from '../utils/episodes';
import { formatDuration, formatResolution } from '../utils/format';
import { previewBox } from '../utils/preview-box';

import * as Interfaces from '../interfaces';

type Player = ReturnType<typeof videojs>;

/**
 * Floating preview of the hovered tile: muted video that fills the 16:9 area (no black bars),
 * with title, details and actions on a translucent layer over the video.
 * Rendered once in the app root, positioned over the tile.
 */
@Component({
  selector: 'app-tile-preview',
  imports: [],
  templateUrl: './tile-preview.component.html',
  styleUrl: './tile-preview.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class TilePreviewComponent implements OnDestroy {
  readonly formatDuration = formatDuration;
  readonly formatResolution = formatResolution;
  readonly episodeLabel = episodeLabel;

  readonly preview = inject(TilePreviewService);
  readonly videoService = inject(VideoService);
  readonly progress = inject(ProgressService);
  private readonly nav = inject(NavigationService);
  private readonly volume = inject(VolumeService);
  private readonly settings = inject(SettingsService);

  private readonly mediaRef = viewChild<ElementRef<HTMLElement>>('media');

  /** Video is actually playing (thumbnail can go). */
  readonly playing = signal(false);
  /** Actual muted state of the player (mirrored from video.js, drives the icon). */
  readonly muted = signal(true);

  /** Title and description are shown instead of the video. */
  readonly infoOpen = signal(false);

  /** Previews start with sound (settings, or the user turned it on in the last one). */
  private wantsSound: boolean = false;

  /** Card size and position. */
  readonly box = computed(() => {
    const tile = this.preview.anchor();
    return tile ? previewBox(tile, window) : null;
  });

  private player?: Player;

  constructor() {
    effect(() => this.wantsSound = this.settings.tilePreview() === 'sound');
    effect(() => {
      const video = this.preview.video();
      const media = this.mediaRef()?.nativeElement;
      untracked(() => this.show(video, media));
    });
  }

  /** New player for the previewed video; every preview starts with the video, not the info. */
  private show(video: Interfaces.Video | null, media: HTMLElement | undefined): void {
    this.disposePlayer();
    this.infoOpen.set(false);
    if (!video || !media) return;
    this.progress.load([video.key]);
    this.createPlayer(video, media);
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

    // the icon mirrors the player (see mirrorState); video.js queues the call until its tech is ready
    const mute = !this.muted();
    this.wantsSound = !mute;
    if (!mute) player.volume(this.previewVolume);
    player.muted(mute);
  }

  /** Starts muted unless the user turned the sound on before. */
  private createPlayer(video: Interfaces.Video, media: HTMLElement): void {
    // no `autoplay: 'muted'`: video.js would mute again on load and undo the user's click
    this.player = videojs(this.createVideoElement(media), {
      controls: false,
      muted: !this.wantsSound,
      loop: true,
      fill: true,
      preload: 'auto',
      disablePictureInPicture: true,
      sources: [{ src: video.hls_url, type: 'application/x-mpegURL' }]
    });
    this.mirrorState(this.player);
  }

  /** Own <video> element, so Angular and video.js never fight over the DOM. */
  private createVideoElement(media: HTMLElement): HTMLVideoElement {
    const element = document.createElement('video');
    element.className = 'video-js';
    element.setAttribute('playsinline', '');
    return media.appendChild(element);
  }

  private mirrorState(player: Player): void {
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
    if (!player.muted()) player.volume(this.previewVolume);
    const attempt = player.play();
    attempt?.catch(() => {
      if (player.isDisposed() || player.muted()) return;
      player.muted(true);
      player.play()?.catch(() => { });
    });
  }

  /** Previews are half as loud as the chosen volume. */
  private get previewVolume(): number {
    return this.volume.level / 2;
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
