import { ChangeDetectorRef, Component, ChangeDetectionStrategy, ElementRef, OnDestroy, OnInit, ViewChild, effect, inject } from '@angular/core';
import videojs from 'video.js';
import { VideoRowComponent } from '../../video-row/video-row.component';
import { TilePreviewService } from '../../services/tile-preview.service';
import { VideoService } from '../../services/video.service';
import { NavigationService } from '../../services/navigation.service';
import { durationSeconds, formatResolution } from '../../utils/format';

import * as Interfaces from '../../interfaces';

type Player = ReturnType<typeof videojs>;

/** Start page: preview of a random film, "continue watching", newest films and the watchlist. */
@Component({
  selector: 'app-dashboard',
  imports: [VideoRowComponent],
  templateUrl: './dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit, OnDestroy {
  @ViewChild('previewVideo', { static: true }) previewVideo!: ElementRef<HTMLVideoElement>;

  /** Preview starts after this delay (ms). */
  readonly START_DELAY: number = 2500;
  /** Preview plays this long before fading out (ms). */
  readonly PLAY_DURATION: number = 30000;
  /** Pause between two preview runs (ms). */
  readonly REPLAY_DELAY: number = 10000;

  readonly formatResolution = formatResolution;

  videoData: Interfaces.Video[] = [];
  /** Films, newest first. */
  newest: Interfaces.Video[] = [];
  previewVideoData?: Interfaces.Video;

  /** User muted the preview. */
  previewVideoMuted: boolean = false;
  thumbnailVisible: boolean = true;

  private player?: Player;
  private lastMuted: boolean = true;
  private volumeInterval?: ReturnType<typeof setInterval>;
  private fadeOutTimeout?: ReturnType<typeof setTimeout>;
  private restartTimeout?: ReturnType<typeof setTimeout>;
  private startTimeout?: ReturnType<typeof setTimeout>;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly nav = inject(NavigationService);
  readonly videoService = inject(VideoService);
  private readonly tilePreview = inject(TilePreviewService);

  constructor() {
    // a tile preview takes over: fade out the sound of the big preview
    effect(() => {
      if (this.tilePreview.video() && this.player) this.mutePreviewVideoAudio();
    });
  }

  /** Sorts films by date, picks a random preview, refreshes "continue watching". */
  ngOnInit(): void {
    this.videoData = this.videoService.getVideoData();
    this.newest = [...this.videoData].sort((a, b) => b.created_at.localeCompare(a.created_at));

    if (this.videoData.length) {
      this.previewVideoData = this.videoData[Math.floor(Math.random() * this.videoData.length)];
      this.initPlayer();
    }
    this.videoService.refreshContinueWatching();
  }

  /** Opens the player for the preview video. */
  play(): void {
    if (this.previewVideoData) this.nav.watch(this.previewVideoData.key);
  }

  /** Opens the player for a "continue watching" entry. */
  resume(item: Interfaces.ContinueWatchingItem): void {
    this.nav.watch(item.video.key);
  }

  /** Adds/removes the preview video from the watchlist. */
  toggleWatchlist(): void {
    if (this.previewVideoData) this.videoService.toggleVideoInViewList(this.previewVideoData);
  }

  /** Toggles preview sound. */
  toggleMute(): void {
    if (!this.player) return;

    if (this.previewVideo.nativeElement.muted) {
      this.player.muted(false);
      this.player.volume(0.4);
      this.previewVideoMuted = false;
    } else {
      this.player.muted(true);
      this.previewVideoMuted = true;
    }
  }

  /** Fades out the sound of the big preview (while a tile preview is open). */
  mutePreviewVideoAudio(): void {
    this.videoService.fadeAudio(this.previewVideo.nativeElement, false);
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

  /** Creates the muted, control-less preview player and starts it after `START_DELAY`. */
  private initPlayer(): void {
    if (!this.previewVideoData) return;

    this.player = videojs(this.previewVideo.nativeElement, {
      controls: false,
      preload: 'auto',
      muted: true,
      fluid: true,
      disablePictureInPicture: true,
      sources: [{ src: this.previewVideoData.hls_url, type: 'application/x-mpegURL' }]
    });
    this.player.volume(0);
    this.player.on('volumechange', () => this.onVolumeChange());
    this.player.ready(() => {
      this.startTimeout = setTimeout(() => {
        this.startPreview();
        this.scheduleStop();
      }, this.START_DELAY);
    });
  }

  /** Plays the preview (once it can play) and hides the thumbnail. */
  private startPreview(): void {
    const player = this.player;
    if (!player || (player.readyState() ?? 0) < 2) return;

    player.play()?.catch((error: any) => {
      if (error.name !== 'AbortError') console.error('Error during video playback:', error);
    });
    this.fadeInVolume();
    this.setThumbnailVisible(false);
  }

  /** Stops preview after `PLAY_DURATION`. */
  private scheduleStop(): void {
    this.clearTimers();
    this.fadeOutTimeout = setTimeout(() => this.fadeOutAndPause(), this.PLAY_DURATION);
  }

  /** Fades out over 3 s, pauses, shows thumbnail, schedules the next run. */
  private fadeOutAndPause(): void {
    const player = this.player;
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
        this.restartTimeout = setTimeout(() => this.restart(), this.REPLAY_DELAY);
      }
    }, 3000 / steps);
  }

  /** Starts the preview again from the beginning. */
  private restart(): void {
    this.clearTimers();
    this.setThumbnailVisible(false);
    this.player?.currentTime(0);
    this.fadeInVolume();
    this.scheduleStop();
  }

  /** Starts playback; fades volume from 0.4 to 1 unless the user muted the preview. */
  private fadeInVolume(): void {
    const player = this.player;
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

  /** Re-renders the mute icon when the muted state changes (also from timers). */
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

  private clearTimers(): void {
    clearTimeout(this.fadeOutTimeout);
    clearTimeout(this.restartTimeout);
    clearInterval(this.volumeInterval);
  }

  ngOnDestroy(): void {
    this.clearTimers();
    clearTimeout(this.startTimeout);
    this.player?.dispose();
  }
}
