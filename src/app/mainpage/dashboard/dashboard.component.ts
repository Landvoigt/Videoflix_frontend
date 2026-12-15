import { ChangeDetectorRef, Component, ChangeDetectionStrategy, ElementRef, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import videojs from 'video.js';
import { SlideshowComponent } from './slideshow/slideshow.component';
import { VideoService } from '../../services/video.service';

import { durationSeconds, formatResolution } from '../../utils/format';
import { NavigationService } from '../../services/navigation.service';

import * as Interfaces from '../../interfaces';

type Player = ReturnType<typeof videojs>;

@Component({
  selector: 'app-dashboard',
  imports: [SlideshowComponent],
  templateUrl: './dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit, OnDestroy {
  @ViewChild('previewVideo', { static: true }) previewVideo!: ElementRef<HTMLVideoElement>;
  videoJsPlayer?: Player;

  videoData: Interfaces.Video[] = [];
  oddVideoData: Interfaces.Video[] = [];
  evenVideoData: Interfaces.Video[] = [];
  previewVideoData?: Interfaces.Video;

  readonly START_DELAY: number = 2500;
  readonly PLAY_DURATION: number = 30000;
  readonly REPLAY_DELAY: number = 10000;

  private volumeInterval?: ReturnType<typeof setInterval>;
  private fadeOutTimeout?: ReturnType<typeof setTimeout>;
  private restartTimeout?: ReturnType<typeof setTimeout>;
  private startTimeout?: ReturnType<typeof setTimeout>;

  readonly formatResolution = formatResolution;

  previewVideoMuted: boolean = false;
  thumbnailVisible: boolean = true;
  loading: boolean = true;
  fullscreen: boolean = false;
  private lastMuted: boolean = true;

  private readonly cdr = inject(ChangeDetectorRef);
  readonly videoService = inject(VideoService);
  private readonly nav = inject(NavigationService);

  ngOnInit(): void {
    this.loadVideos();
    this.videoService.refreshContinueWatching();
  }

  /** Reads videos from cache, picks random preview and starts it. */
  loadVideos() {
    this.videoData = this.videoService.getVideoData();
    this.oddVideoData = this.videoData.filter((_, index) => index % 2 !== 0);
    this.evenVideoData = this.videoData.filter((_, index) => index % 2 === 0);

    if (this.videoData.length === 0) {
      this.videoService.fetchVideoData(true);
    } else {
      this.previewVideoData = this.videoData[Math.floor(Math.random() * this.videoData.length)];
      this.initPlayer();
    }

    this.loading = false;
  }

  /** Creates video.js player for preview video. */
  initPlayer(): void {
    if (!this.previewVideoData) return;

    this.videoJsPlayer = videojs(this.previewVideo.nativeElement, {
      controls: false,
      preload: 'auto',
      muted: true,
      fluid: true,
      disablePictureInPicture: true,
      sources: [{ src: this.previewVideoData.hls_url, type: 'application/x-mpegURL' }]
    });
    this.videoJsPlayer.on('fullscreenchange', () => this.handleFullscreenChange());
    this.videoJsPlayer.volume(0);
    this.videoJsPlayer.on('volumechange', () => this.onVolumeChange());
    this.videoJsPlayer.ready(() => {
      this.startTimeout = setTimeout(() => {
        this.playPreviewVideo();
        this.scheduleStop();
      }, this.START_DELAY);
    });
  }

  /** Stops preview after `PLAY_DURATION`. */
  scheduleStop(): void {
    this.clearTimeouts();
    this.fadeOutTimeout = setTimeout(() => this.fadeOutVolumeAndStop(), this.PLAY_DURATION);
  }

  /** Fades out over 3 s, pauses, schedules replay. */
  fadeOutVolumeAndStop(): void {
    const player = this.videoJsPlayer;
    if (!player) return;

    const steps = 10;
    let currentVolume = player.volume() ?? 0;
    const volumeDecrement = currentVolume / steps;

    this.setThumbnailVisible(true);

    this.volumeInterval = setInterval(() => {
      currentVolume = Math.max(currentVolume - volumeDecrement, 0);
      player.volume(currentVolume);

      if (currentVolume <= 0) {
        clearInterval(this.volumeInterval);
        player.pause();
        this.restartTimeout = setTimeout(() => this.restartVideo(), this.REPLAY_DELAY);
      }
    }, 3000 / steps);
  }

  /** Restarts preview from beginning. */
  restartVideo(): void {
    this.clearTimeouts();
    this.setThumbnailVisible(false);
    this.videoJsPlayer?.currentTime(0);
    this.scheduleStop();
  }

  /** Toggles controls with fullscreen; restarts with sound when entering. */
  handleFullscreenChange(): void {
    const player = this.videoJsPlayer;
    if (!player) return;

    this.fullscreen = !!player.isFullscreen();
    player.controls(this.fullscreen);

    if (this.fullscreen) {
      player.muted(true);
      player.currentTime(0);
      this.fadeInVolume();
    } else {
      clearInterval(this.volumeInterval);
    }
    this.cdr.detectChanges();
  }

  /** Starts muted preview if ready and not in fullscreen. */
  playPreviewVideo(): void {
    const player = this.videoJsPlayer;
    if (!player) return;

    player.muted(true);
    clearInterval(this.volumeInterval);

    if ((player.readyState() ?? 0) >= 2 && !this.fullscreen) {
      player.play()?.catch((error: any) => {
        if (error.name !== 'AbortError') console.error('Error during video playback:', error);
      });
      this.fadeInVolume();
      this.setThumbnailVisible(false);
    }
  }

  /** Opens the player for the preview video. */
  play(): void {
    if (this.previewVideoData) this.nav.watch(this.previewVideoData.key);
  }

  /** Opens the player for a "continue watching" entry. */
  resume(item: Interfaces.ContinueWatchingItem): void {
    this.nav.watch(item.video.key);
  }

  /** Watched share of an entry in percent (0 while duration unknown). */
  progressPercent(item: Interfaces.ContinueWatchingItem): number {
    const total = durationSeconds(item.video.duration);
    return total ? Math.min(100, Math.round(item.position / total * 100)) : 0;
  }

  /** Remaining time of an entry, e.g. "23m left". */
  remaining(item: Interfaces.ContinueWatchingItem): string {
    const left = durationSeconds(item.video.duration) - item.position;
    if (left <= 0) return '';
    const minutes = Math.ceil(left / 60);
    return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m left` : `${minutes}m left`;
  }

  /** Fades volume from 0.4 to 1 (unless muted by user). */
  fadeInVolume(): void {
    const player = this.videoJsPlayer;
    if (!player) return;

    if (this.previewVideoMuted) {
      player.play();
      return;
    }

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

  /** Toggles preview sound. */
  toggleMute() {
    if (!this.videoJsPlayer) return;

    if (this.previewVideo.nativeElement.muted) {
      this.videoJsPlayer.muted(false);
      this.videoJsPlayer.volume(0.4);
      this.previewVideoMuted = false;
    } else {
      this.videoJsPlayer.muted(true);
      this.previewVideoMuted = true;
    }
  }

  /** Fades out preview sound (e.g. while hovering slideshow). */
  mutePreviewVideoAudio() {
    this.videoService.fadeAudio(this.previewVideo.nativeElement, false);
  }

  /** Adds/removes preview video from the liked list. */
  toggleVideoInViewList() {
    if (this.previewVideoData && !this.videoService.updatingViewList()) {
      this.videoService.toggleVideoInViewList(this.previewVideoData);
    }
  }

  /** Re-renders mute icon when muted state changes (also from timers). */
  private onVolumeChange(): void {
    const muted = this.previewVideo.nativeElement.muted;
    if (muted === this.lastMuted) return;
    this.lastMuted = muted;
    this.cdr.detectChanges();
  }

  private setThumbnailVisible(visible: boolean): void {
    this.thumbnailVisible = visible;
    this.cdr.detectChanges();
  }

  private clearTimeouts() {
    clearTimeout(this.fadeOutTimeout);
    clearTimeout(this.restartTimeout);
    clearInterval(this.volumeInterval);
  }

  ngOnDestroy(): void {
    this.clearTimeouts();
    clearTimeout(this.startTimeout);
    this.videoJsPlayer?.dispose();
  }
}
