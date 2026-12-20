import { AfterViewInit, ChangeDetectorRef, Component, ChangeDetectionStrategy, ElementRef, HostListener, OnDestroy, OnInit, ViewChild, computed, effect, inject, signal } from '@angular/core';
import videojs from 'video.js';
import { VideoRowComponent } from '../../video-row/video-row.component';
import { EmptyStateComponent } from '../../empty-state/empty-state.component';
import { TilePreviewService } from '../../services/tile-preview.service';
import { VideoService } from '../../services/video.service';
import { ProgressService } from '../../services/progress.service';
import { NavigationService } from '../../services/navigation.service';
import { episodeLabel } from '../../utils/episodes';
import { fadeOutAudio } from '../../utils/audio';
import { durationSeconds, formatResolution, formatSeconds } from '../../utils/format';

import * as Interfaces from '../../interfaces';

type Player = ReturnType<typeof videojs>;

/** Start page: preview of a random film, "continue watching", newest films and series, the watchlist. */
@Component({
  selector: 'app-dashboard',
  imports: [VideoRowComponent, EmptyStateComponent],
  templateUrl: './dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  /** Only there if there is a film to preview. */
  @ViewChild('previewVideo') previewVideo?: ElementRef<HTMLVideoElement>;

  /** Preview starts after this delay (ms). */
  readonly START_DELAY: number = 2500;
  /** Preview plays this long before fading out (ms). */
  readonly PLAY_DURATION: number = 60000;
  /** Pause between two preview runs (ms). */
  readonly REPLAY_DELAY: number = 60000;

  readonly formatResolution = formatResolution;

  previewVideoData?: Interfaces.Video;

  /** User muted the preview. */
  previewVideoMuted: boolean = false;
  thumbnailVisible: boolean = true;
  /** Actual muted state of the player (mirrored from video.js, drives the mute icon). */
  readonly heroMuted = signal(true);

  private player?: Player;
  private volumeInterval?: ReturnType<typeof setInterval>;
  private fadeOutTimeout?: ReturnType<typeof setTimeout>;
  private restartTimeout?: ReturnType<typeof setTimeout>;
  private startTimeout?: ReturnType<typeof setTimeout>;

  /** Pausing between two runs (in contrast to: playing). */
  private betweenRuns: boolean = false;
  /** Paused because nobody can see it (scrolled away or other tab). */
  private suspended: boolean = false;
  private inView: boolean = true;
  private visibility?: IntersectionObserver;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly nav = inject(NavigationService);
  readonly videoService = inject(VideoService);
  readonly progress = inject(ProgressService);
  private readonly tilePreview = inject(TilePreviewService);

  /** Newest first. */
  readonly newestFilms = computed(() => newestFirst(this.videoService.films()));
  readonly newestSeries = computed(() => newestFirst(this.videoService.series()));

  constructor() {
    // a tile preview takes over: fade out the sound of the big preview
    effect(() => {
      if (this.tilePreview.video() && this.player) this.mutePreviewVideoAudio();
    });
  }

  /** Picks a random preview, refreshes "continue watching", loads the series. */
  ngOnInit(): void {
    const films = this.videoService.films();
    this.previewVideoData = films[Math.floor(Math.random() * films.length)];
    this.progress.refresh();
    this.videoService.getSeries().subscribe({ error: (err) => console.warn('Series could not be loaded', err) });
  }

  ngAfterViewInit(): void {
    this.initPlayer();
    this.watchVisibility();
  }

  /** Opens the player for the preview video. */
  play(): void {
    if (this.previewVideoData) this.nav.watch(this.previewVideoData.key);
  }

  /** Opens the player for a "continue watching" entry. */
  resume(item: Interfaces.ContinueWatchingItem): void {
    this.nav.watch(item.video.key);
  }

  /** Removes an entry from "continue watching" (with undo). */
  remove(item: Interfaces.ContinueWatchingItem): void {
    this.progress.remove(item, this.entryTitle(item));
  }

  /** Series title for episodes (once the series are loaded), else the title of the video. */
  entryTitle(item: Interfaces.ContinueWatchingItem): string {
    return this.videoService.seriesTitle(item.video.series) || item.video.title;
  }

  /** "S1:E2 · Title" for episodes, empty for films. */
  entryEpisode(item: Interfaces.ContinueWatchingItem): string {
    return item.video.series ? `${episodeLabel(item.video)} · ${item.video.title}` : '';
  }

  /** Adds/removes the preview video from the watchlist. */
  toggleWatchlist(): void {
    if (this.previewVideoData) this.videoService.toggleWatchlist(this.previewVideoData);
  }

  /** Toggles preview sound. */
  toggleMute(): void {
    if (!this.player) return;

    // the icon mirrors the player, so toggle what it shows
    if (this.heroMuted()) {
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
    if (this.previewVideo) fadeOutAudio(this.previewVideo.nativeElement);
  }

  /** Watched share of an entry in percent (0 while duration unknown). */
  progressPercent(item: Interfaces.ContinueWatchingItem): number {
    const total = durationSeconds(item.video.duration);
    return total ? Math.min(100, Math.round(item.position / total * 100)) : 0;
  }

  /** Remaining time of an entry, e.g. "23min left". */
  remaining(item: Interfaces.ContinueWatchingItem): string {
    const left = durationSeconds(item.video.duration) - item.position;
    return left > 0 ? `${formatSeconds(left)} left` : '';
  }

  /** Creates the muted, control-less preview player and starts it after `START_DELAY`. */
  private initPlayer(): void {
    if (!this.previewVideoData || !this.previewVideo) return;

    this.player = videojs(this.previewVideo.nativeElement, {
      controls: false,
      preload: 'auto',
      muted: true,
      loop: true, // films shorter than PLAY_DURATION
      fill: true,
      disablePictureInPicture: true,
      sources: [{ src: this.previewVideoData.hls_url, type: 'application/x-mpegURL' }]
    });
    this.player.volume(0);
    // always mirror the real state (also changes from timers, the tile preview or the browser)
    const player = this.player;
    player.on('volumechange', () => this.heroMuted.set(!!player.muted()));
    player.ready(() => this.heroMuted.set(!!player.muted()));
    this.player.ready(() => {
      this.startTimeout = setTimeout(() => this.startRun(), this.START_DELAY);
    });
  }

  /** Plays the preview for `PLAY_DURATION` (later, if it is not visible right now). */
  private startRun(): void {
    this.betweenRuns = false;
    if (this.suspended) return;
    this.startPreview();
    this.scheduleStop();
  }

  /** Stops the preview while it is scrolled away or the tab is in the background. */
  private watchVisibility(): void {
    if (!this.previewVideo) return;
    this.visibility = new IntersectionObserver(([entry]) => {
      this.inView = entry.isIntersecting;
      this.updateSuspended();
    }, { threshold: 0.2 });
    this.visibility.observe(this.previewVideo.nativeElement);
  }

  @HostListener('document:visibilitychange')
  updateSuspended(): void {
    const suspended = !this.inView || document.hidden;
    if (!this.player || suspended === this.suspended) return;
    this.suspended = suspended;

    this.clearTimers();
    clearTimeout(this.startTimeout);
    if (suspended) {
      this.player.pause();
    } else if (this.betweenRuns) {
      this.scheduleRestart();
    } else {
      this.startRun();
    }
  }

  /** Plays the preview once it can play (waits for `canplay` if it is still loading). */
  private startPreview(): void {
    const player = this.player;
    if (!player || this.suspended) return;
    if ((player.readyState() ?? 0) < 2) {
      player.one('canplay', () => this.startPreview());
      return;
    }
    this.playPreview();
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
    this.betweenRuns = true;

    this.volumeInterval = setInterval(() => {
      currentVolume = Math.max(currentVolume - volumeDecrement, 0);
      player.volume(currentVolume);

      if (currentVolume <= 0) {
        clearInterval(this.volumeInterval);
        player.pause();
        this.scheduleRestart();
      }
    }, 3000 / steps);
  }

  /** Starts the preview again from the beginning after `REPLAY_DELAY`. */
  private scheduleRestart(): void {
    this.restartTimeout = setTimeout(() => {
      this.player?.currentTime(0);
      this.startRun();
    }, this.REPLAY_DELAY);
  }

  /**
   * Plays with sound fading in from 0.4 to 1, unless the user muted the preview or the browser
   * doesn't allow sound yet (no click on the page so far, e.g. after a reload): then it plays muted
   * instead of not at all. The thumbnail only goes once the video really runs.
   */
  private playPreview(): void {
    const player = this.player;
    if (!player) return;

    player.one('playing', () => this.setThumbnailVisible(false));
    clearInterval(this.volumeInterval);

    const soundAllowed = navigator.userActivation?.hasBeenActive ?? true;
    if (this.previewVideoMuted || !soundAllowed) {
      this.playMuted(player);
      return;
    }

    const targetVolume = 1;
    let currentVolume = 0.4;
    player.muted(false);
    player.volume(currentVolume);

    const attempt = player.play();
    if (!attempt) return;
    attempt.then(() => {
      if (this.player !== player || player.paused()) return; // left or stopped meanwhile
      this.volumeInterval = setInterval(() => {
        currentVolume = Math.min(currentVolume + 0.05, targetVolume);
        if (currentVolume < targetVolume) {
          player.volume(currentVolume);
        } else {
          clearInterval(this.volumeInterval);
        }
      }, 1000);
    }).catch(() => this.playMuted(player)); // sound blocked by the browser
  }

  private playMuted(player: Player): void {
    player.muted(true);
    player.play()?.catch((error: any) => {
      if (error?.name !== 'AbortError') console.warn('Preview could not be played', error);
    });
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
    this.visibility?.disconnect();
    this.player?.dispose();
    this.player = undefined;
  }
}

function newestFirst<T extends { created_at: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => b.created_at.localeCompare(a.created_at));
}
