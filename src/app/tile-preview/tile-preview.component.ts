import { Component, ChangeDetectionStrategy, ElementRef, OnDestroy, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import videojs from 'video.js';
import { TilePreviewService } from '../services/tile-preview.service';
import { VideoService } from '../services/video.service';
import { NavigationService } from '../services/navigation.service';
import { formatDuration, formatResolution } from '../utils/format';

import * as Interfaces from '../interfaces';

type Player = ReturnType<typeof videojs>;

/** Rough height of the info part below the video, to keep the card inside the window (px). */
const INFO_HEIGHT = 150;
const MARGIN = 12;

/**
 * Floating preview of the hovered tile: muted video that fills the 16:9 area (no black bars),
 * title, details and actions. Rendered once in the app root, positioned over the tile.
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

  readonly preview = inject(TilePreviewService);
  readonly videoService = inject(VideoService);
  private readonly nav = inject(NavigationService);

  private readonly mediaRef = viewChild<ElementRef<HTMLElement>>('media');

  /** Video is actually playing (thumbnail can go). */
  readonly playing = signal(false);
  readonly muted = signal(true);

  /** Card size and position: 1.5x the tile, centered on it, kept inside the window. */
  readonly box = computed(() => {
    const anchor = this.preview.anchor();
    if (!anchor) return null;

    const width = Math.min(Math.max(anchor.width * 1.5, 320), 440, window.innerWidth - 2 * MARGIN);
    const mediaHeight = width * 9 / 16;
    const left = clamp(anchor.left + anchor.width / 2 - width / 2, MARGIN, window.innerWidth - width - MARGIN);
    const top = clamp(anchor.top + anchor.height / 2 - mediaHeight / 2, MARGIN,
      window.innerHeight - mediaHeight - INFO_HEIGHT - MARGIN);
    return { width, left, top };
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
    const muted = !this.muted();
    this.muted.set(muted);
    this.player?.muted(muted);
    if (!muted) this.player?.volume(0.5);
  }

  /** Player on an own <video> element, so Angular and video.js never fight over the DOM. */
  private createPlayer(video: Interfaces.Video, media: HTMLElement): void {
    const element = document.createElement('video');
    element.className = 'video-js';
    element.setAttribute('playsinline', '');
    media.appendChild(element);

    this.playing.set(false);
    this.player = videojs(element, {
      controls: false,
      autoplay: 'muted',
      muted: true,
      loop: true,
      fill: true,
      preload: 'auto',
      disablePictureInPicture: true,
      sources: [{ src: video.hls_url, type: 'application/x-mpegURL' }]
    });
    this.player.muted(this.muted());
    this.player.on('playing', () => this.playing.set(true));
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
