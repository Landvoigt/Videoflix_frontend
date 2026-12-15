import { AfterViewInit, ChangeDetectorRef, Component, ChangeDetectionStrategy, ElementRef, Input, OnDestroy, ViewChild, inject } from '@angular/core';
import videojs from 'video.js';
import { VideoService } from '../services/video.service';
import { NavigationService } from '../services/navigation.service';

import { formatDuration, formatResolution } from '../utils/format';

import * as Interfaces from '../interfaces';

type Player = ReturnType<typeof videojs>;

@Component({
  selector: 'app-video',
  imports: [],
  templateUrl: './video.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './video.component.scss'
})
export class VideoComponent implements AfterViewInit, OnDestroy {
  @ViewChild('videoPlayer') videoPlayer!: ElementRef<HTMLVideoElement>;
  @Input({ required: true }) video!: Interfaces.Video;

  readonly HOVER_DELAY: number = 1000;
  readonly PLAY_DURATION: number = 30000;

  videoJsPlayer?: Player;
  private videoStartTimeout?: ReturnType<typeof setTimeout>;
  private videoStopTimeout?: ReturnType<typeof setTimeout>;
  private volumeInterval?: ReturnType<typeof setInterval>;

  readonly formatDuration = formatDuration;
  readonly formatResolution = formatResolution;

  hovering: boolean = false;
  fullscreen: boolean = false;
  thumbnailVisible: boolean = true;
  panelVisible: boolean = false;
  infoVisible: boolean = false;

  private readonly cdr = inject(ChangeDetectorRef);
  readonly videoService = inject(VideoService);
  private readonly nav = inject(NavigationService);

  /** Creates video.js player. */
  ngAfterViewInit(): void {
    this.videoJsPlayer = videojs(this.videoPlayer.nativeElement, {
      controls: true,
      preload: 'auto',
      muted: true,
      fluid: true,
      disablePictureInPicture: true,
      sources: [{ src: this.video.hls_url, type: 'application/x-mpegURL' }]
    });
    this.videoJsPlayer.on('fullscreenchange', () => this.handleFullscreenChange());
    this.videoJsPlayer.volume(0.4);
  }

  /** Restarts with sound in fullscreen; resets tile when leaving. */
  handleFullscreenChange(): void {
    const player = this.videoJsPlayer;
    if (!player) return;

    this.fullscreen = !!player.isFullscreen();
    if (this.fullscreen) {
      player.muted(true);
      player.currentTime(0);
      this.fadeInVolume();
    } else {
      clearInterval(this.volumeInterval);
      this.hovering = false;
      this.panelVisible = false;
      this.stopVideo();
      this.thumbnailVisible = true;
    }
    this.cdr.detectChanges();
  }

  /** Starts at 0.4 volume, fades up to 1. */
  fadeInVolume(): void {
    const player = this.videoJsPlayer;
    if (!player) return;

    const targetVolume = 1;
    let currentVolume = 0.4;

    player.muted(false);
    player.volume(currentVolume);
    player.play();
    clearInterval(this.volumeInterval);

    this.volumeInterval = setInterval(() => {
      currentVolume = Math.min(currentVolume + 0.05, targetVolume);
      if (currentVolume < targetVolume) {
        player.volume(currentVolume);
      } else {
        clearInterval(this.volumeInterval);
      }
    }, 1000);
  }

  /** Shows panel, starts preview after `HOVER_DELAY`. */
  onHover(): void {
    clearInterval(this.volumeInterval);
    clearTimeout(this.videoStartTimeout);
    this.panelVisible = true;

    this.videoStartTimeout = setTimeout(() => {
      if ((this.videoJsPlayer?.readyState() ?? 0) >= 2 && !this.fullscreen) {
        this.thumbnailVisible = false;
        this.fadeInVolume();
        this.hovering = true;
        this.stopVideoAfterTimeout();
        this.cdr.detectChanges();
      }
    }, this.HOVER_DELAY);
  }

  /** Hides panel, stops preview (unless fullscreen). */
  onLeave(): void {
    this.hovering = false;
    this.panelVisible = false;
    clearTimeout(this.videoStartTimeout);
    clearTimeout(this.videoStopTimeout);
    clearInterval(this.volumeInterval);
    if (!this.fullscreen) {
      this.thumbnailVisible = true;
      this.stopVideo();
    }
  }

  /** Pauses and rewinds preview after `PLAY_DURATION`. */
  stopVideoAfterTimeout(): void {
    clearTimeout(this.videoStopTimeout);
    this.videoStopTimeout = setTimeout(() => {
      if (!this.fullscreen) this.stopVideo();
    }, this.PLAY_DURATION);
  }

  /** Pauses and rewinds. */
  stopVideo(): void {
    this.videoJsPlayer?.pause();
    this.videoJsPlayer?.currentTime(0);
  }

  /** Opens the player for this video. */
  play(): void {
    this.stopVideo();
    this.nav.watch(this.video.key);
  }

  showInfo(): void {
    this.infoVisible = true;
  }

  hideInfo(): void {
    this.infoVisible = false;
  }

  ngOnDestroy(): void {
    clearTimeout(this.videoStartTimeout);
    clearTimeout(this.videoStopTimeout);
    clearInterval(this.volumeInterval);
    this.videoJsPlayer?.dispose();
  }
}
