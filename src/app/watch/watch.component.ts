import { ChangeDetectorRef, Component, ChangeDetectionStrategy, DestroyRef, ElementRef, HostListener, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { Observable, Subscription, map, of, retry, switchMap, timer } from 'rxjs';
import videojs from 'video.js';
import { RestService } from '../services/rest.service';
import { ErrorService } from '../services/error.service';
import { AlertService } from '../services/alert.service';
import { NavigationService } from '../services/navigation.service';
import { ProfileService } from '../services/profile.service';
import { ProgressService } from '../services/progress.service';
import { VolumeService } from '../services/volume.service';
import { SettingsService } from '../services/settings.service';
import { pageTitle } from '../services/title.strategy';
import { episodeAfter, episodeLabel } from '../utils/episodes';
import { formatDuration, formatResolution } from '../utils/format';

import * as Interfaces from '../interfaces';

type Player = ReturnType<typeof videojs>;

/**
 * Full-screen player for one film or episode; resumes and saves the watch position of the profile.
 * After an episode the next one starts by itself (can be cancelled).
 */
@Component({
  selector: 'app-watch',
  imports: [],
  templateUrl: './watch.component.html',
  styleUrl: './watch.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class WatchComponent implements OnInit, OnDestroy {
  @ViewChild('player', { static: true }) playerRef!: ElementRef<HTMLVideoElement>;

  /** Save at most this often while playing (ms). */
  readonly SAVE_INTERVAL: number = 10000;
  /** Don't resume for positions this close to the start (s). */
  readonly MIN_RESUME: number = 5;
  /** If the saved position arrives late: only jump there while playback is still this close to the start (s). */
  readonly MAX_LATE_RESUME: number = 30;
  /** Time to cancel before the next episode starts (s). */
  readonly NEXT_COUNTDOWN: number = 8;

  readonly formatDuration = formatDuration;
  readonly formatResolution = formatResolution;
  readonly episodeLabel = episodeLabel;

  video: Interfaces.Video | null = null;
  loading: boolean = true;
  failed: boolean = false;
  readonly overlayVisible = signal(true);

  readonly series = signal<Interfaces.SeriesDetail | null>(null);
  readonly nextEpisode = signal<Interfaces.Video | null>(null);
  /** Seconds until the next episode starts; null = no countdown. */
  readonly countdown = signal<number | null>(null);

  private player?: Player;
  /** Saving starts only once the old position is known, so it can't be overwritten by the first seconds. */
  private progressKnown: boolean = false;
  private lastSavedAt: number = 0;
  private lastSavedPosition: number = -1;
  private hideOverlayTimeout?: ReturnType<typeof setTimeout>;
  private countdownInterval?: ReturnType<typeof setInterval>;
  /** Requests for the current video, cancelled when it changes. */
  private requests = new Subscription();

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly title = inject(Title);
  private readonly rest = inject(RestService);
  private readonly error = inject(ErrorService);
  private readonly alert = inject(AlertService);
  private readonly profileService = inject(ProfileService);
  private readonly progress = inject(ProgressService);
  private readonly volume = inject(VolumeService);
  private readonly settings = inject(SettingsService);
  private readonly nav = inject(NavigationService);

  /** Loads the video of the address; also when it changes to the next episode. */
  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => this.load(params.get('key')!));
  }

  /** Makes sure a profile is selected, loads the video, starts playback. */
  load(key: string): void {
    this.reset();
    this.requests.add(this.ensureProfile().pipe(
      switchMap((profileSelected) => profileSelected ? this.rest.getVideo(key) : of(null))
    ).subscribe({
      next: (video) => video ? this.start(video) : this.nav.profiles(),
      error: (err) => {
        this.error.handleError(err);
        this.nav.leavePlayer(null);
      }
    }));
  }

  /** Back to where the player was opened (saves position first). */
  back(): void {
    this.saveProgress(true);
    this.nav.leavePlayer(this.video?.series);
  }

  /** Starts the next episode. */
  playNext(): void {
    const next = this.nextEpisode();
    this.cancelCountdown();
    if (next) this.nav.watchNext(next.key);
  }

  /** Stays at the end of this episode. */
  cancelCountdown(): void {
    clearInterval(this.countdownInterval);
    this.countdown.set(null);
  }

  /** Shows title/back button, hides them again after a while during playback. */
  showOverlay(): void {
    this.overlayVisible.set(true);
    clearTimeout(this.hideOverlayTimeout);
    this.hideOverlayTimeout = setTimeout(() => {
      if (this.player && !this.player.paused()) {
        this.overlayVisible.set(false);
        this.cdr.detectChanges();
      }
    }, 3000);
  }

  /** True if a profile is selected; restores it after a reload. */
  private ensureProfile(): Observable<boolean> {
    return this.profileService.profileSelected ? of(true) : this.profileService.restoreProfile();
  }

  /** Saves the old video and forgets everything about it. */
  private reset(): void {
    this.saveProgress(true);
    this.requests.unsubscribe();
    this.requests = new Subscription();
    this.cancelCountdown();
    this.player?.pause();
    this.video = null;
    this.loading = true;
    this.failed = false;
    this.nextEpisode.set(null);
    this.progressKnown = false;
    this.lastSavedPosition = -1;
    this.cdr.detectChanges();
  }

  /** Plays the video, loads the saved position and the series of an episode. */
  private start(video: Interfaces.Video): void {
    this.video = video;
    this.loading = false;
    this.title.setTitle(pageTitle(video.title));
    this.cdr.detectChanges();

    this.playSource({ src: video.hls_url, type: 'application/x-mpegURL' });
    this.resume(video);
    if (video.series) this.loadSeries(video.series, video);
    this.showOverlay();
  }

  /** Plays in the existing player (next episode) or creates it. */
  private playSource(source: { src: string; type: string }): void {
    if (this.player) {
      this.player.src(source);
      this.player.play()?.catch(() => { }); // blocked by the browser: the play button stays
    } else {
      this.player = this.createPlayer(source);
    }
  }

  private createPlayer(source: { src: string; type: string }): Player {
    const player = this.newPlayer(source);
    this.volume.connect(player);
    player.ready(() => player.el().querySelector<HTMLElement>('.vjs-tech')?.focus({ preventScroll: true }));
    player.on('timeupdate', () => this.saveProgress());
    player.on('pause', () => {
      this.saveProgress(true);
      this.overlayVisible.set(true);
      this.cdr.detectChanges();
    });
    player.on('play', () => {
      this.cancelCountdown();
      this.showOverlay();
    });
    player.on('ended', () => this.onEnded());
    player.on('error', () => this.onError());
    return player;
  }

  /** Offers the next episode (unless turned off in the settings; the button in the overlay stays). */
  private onEnded(): void {
    this.saveProgress(true);
    if (this.nextEpisode() && this.settings.autoplayNext()) this.startCountdown();
  }

  private onError(): void {
    this.failed = true;
    this.cdr.detectChanges();
  }

  private newPlayer(source: { src: string; type: string }): Player {
    return videojs(this.playerRef.nativeElement, {
      controls: true,
      autoplay: true,
      preload: 'auto',
      fill: true,
      playbackRates: [0.75, 1, 1.25, 1.5],
      controlBar: { skipButtons: { backward: 10, forward: 10 } },
      userActions: { hotkeys: true }, // space: pause, m: mute, f: full screen
      sources: [source]
    });
  }

  /** Jumps to the saved position (unless finished or right at the start). */
  private resume(video: Interfaces.Video): void {
    this.requests.add(this.progress.get(video.key).pipe(
      retry({ count: 4, delay: (_, attempt) => timer(attempt * 2000) })
    ).subscribe({
      next: (progress) => {
        if (progress && !progress.completed && progress.position > this.MIN_RESUME) this.jumpTo(progress.position);
        this.lastSavedPosition = progress?.position ?? -1;
        this.progressKnown = true;
      },
      error: () => this.alert.showError('Your watch position could not be loaded and will not be saved this time.')
    }));
  }

  /** Seeks once the player knows the video, unless the user is already further in. */
  private jumpTo(position: number): void {
    const player = this.player;
    if (!player) return;
    const jump = () => {
      if ((player.currentTime() ?? 0) < Math.min(position, this.MAX_LATE_RESUME)) player.currentTime(position);
    };
    if ((player.readyState() ?? 0) >= 1) {
      jump();
    } else {
      player.one('loadedmetadata', jump);
    }
  }

  /** Loads the series (once per series), to know its title and the next episode. */
  private loadSeries(key: string, video: Interfaces.Video): void {
    const loaded = this.series();
    const series$ = loaded?.key === key ? of(loaded) : this.rest.getSeriesDetail(key);
    this.requests.add(series$.pipe(
      map((series) => ({ series, next: episodeAfter(video, series.episodes) }))
    ).subscribe({
      next: ({ series, next }) => {
        this.series.set(series);
        this.nextEpisode.set(next);
      },
      error: (err) => console.warn('Series could not be loaded', err) // only the next episode is missing
    }));
  }

  private startCountdown(): void {
    this.countdown.set(this.NEXT_COUNTDOWN);
    clearInterval(this.countdownInterval);
    this.countdownInterval = setInterval(() => {
      const left = (this.countdown() ?? 0) - 1;
      if (left > 0) {
        this.countdown.set(left);
      } else {
        this.playNext();
      }
    }, 1000);
  }

  /** Other tab, or this one is about to be closed. */
  @HostListener('document:visibilitychange')
  onVisibilityChange(): void {
    if (document.hidden) this.saveProgress(true);
  }

  /** Saves the current position (throttled unless forced). */
  private saveProgress(force: boolean = false): void {
    if (!this.player || !this.video || !this.progressKnown) return;

    const position = Math.floor(this.player.currentTime() ?? 0);
    const now = Date.now();
    if (position <= 0 || position === this.lastSavedPosition) return;
    if (!force && now - this.lastSavedAt < this.SAVE_INTERVAL) return;

    this.lastSavedAt = now;
    this.lastSavedPosition = position;
    this.progress.save(this.video.key, position);
  }

  ngOnDestroy(): void {
    this.saveProgress(true);
    this.requests.unsubscribe();
    this.cancelCountdown();
    clearTimeout(this.hideOverlayTimeout);
    this.player?.dispose();
  }
}
