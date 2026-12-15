import { ChangeDetectorRef, Component, ChangeDetectionStrategy, ElementRef, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Observable, of, switchMap } from 'rxjs';
import videojs from 'video.js';
import { RestService } from '../services/rest.service';
import { ErrorService } from '../services/error.service';
import { NavigationService } from '../services/navigation.service';
import { ProfileService } from '../services/profile.service';
import { VideoService } from '../services/video.service';
import { formatDuration, formatResolution } from '../utils/format';

import * as Interfaces from '../interfaces';

type Player = ReturnType<typeof videojs>;

/** Full-screen player for one film or episode; resumes and saves the watch position of the profile. */
@Component({
  selector: 'app-watch',
  imports: [],
  templateUrl: './watch.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './watch.component.scss'
})
export class WatchComponent implements OnInit, OnDestroy {
  @ViewChild('player', { static: true }) playerRef!: ElementRef<HTMLVideoElement>;

  /** Save at most this often while playing (ms). */
  readonly SAVE_INTERVAL: number = 10000;
  /** Don't resume for positions this close to the start (s). */
  readonly MIN_RESUME: number = 5;

  readonly formatDuration = formatDuration;
  readonly formatResolution = formatResolution;

  video: Interfaces.Video | null = null;
  loading: boolean = true;
  overlayVisible: boolean = true;

  private player?: Player;
  private profileId: number | null = null;
  private lastSavedAt: number = 0;
  private lastSavedPosition: number = -1;
  private hideOverlayTimeout?: ReturnType<typeof setTimeout>;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly route = inject(ActivatedRoute);
  private readonly rest = inject(RestService);
  private readonly error = inject(ErrorService);
  private readonly profileService = inject(ProfileService);
  private readonly videoService = inject(VideoService);
  readonly nav = inject(NavigationService);

  /** Makes sure a profile is selected, loads video + saved position, starts playback. */
  ngOnInit(): void {
    const key = this.route.snapshot.paramMap.get('key');
    if (!key) {
      this.nav.main();
      return;
    }

    this.ensureProfile().pipe(
      switchMap((profileId) => {
        if (!profileId) {
          this.nav.profiles();
          return of(null);
        }
        this.profileId = profileId;
        return this.rest.getVideo(key);
      })
    ).subscribe({
      next: (video) => {
        if (video) this.start(video);
      },
      error: (err) => {
        this.error.handleError(err);
        this.nav.main();
      }
    });
  }

  /** Back to the series page (episodes) or the main page (saves position first). */
  back(): void {
    this.saveProgress(true);
    if (this.video?.series) {
      this.nav.series(this.video.series);
    } else {
      this.nav.main();
    }
  }

  /** "S1:E3" for episodes, empty for films. */
  episodeLabel(video: Interfaces.Video): string {
    return video.series ? `S${video.season_number}:E${video.episode_number}` : '';
  }

  /** Shows title/back button, hides them again after a while during playback. */
  showOverlay(): void {
    this.overlayVisible = true;
    clearTimeout(this.hideOverlayTimeout);
    this.hideOverlayTimeout = setTimeout(() => {
      if (this.player && !this.player.paused()) {
        this.overlayVisible = false;
        this.cdr.detectChanges();
      }
    }, 3000);
  }

  /** Id of the selected profile; restores it after a reload. */
  private ensureProfile(): Observable<number | null> {
    const current = this.profileService.currentProfileSubject.value;
    if (current?.id) return of(current.id);
    return this.profileService.restoreProfile().pipe(
      switchMap((restored) => of(restored ? this.profileService.currentProfileSubject.value?.id ?? null : null))
    );
  }

  /** Creates the player, resumes at the saved position. */
  private start(video: Interfaces.Video): void {
    this.video = video;
    this.loading = false;
    this.cdr.detectChanges();

    this.player = videojs(this.playerRef.nativeElement, {
      controls: true,
      autoplay: true,
      preload: 'auto',
      fill: true,
      playbackRates: [0.75, 1, 1.25, 1.5],
      sources: [{ src: video.hls_url, type: 'application/x-mpegURL' }]
    });

    this.player.one('loadedmetadata', () => this.resume());
    this.player.on('timeupdate', () => this.saveProgress());
    this.player.on('pause', () => {
      this.saveProgress(true);
      this.overlayVisible = true;
      this.cdr.detectChanges();
    });
    this.player.on('play', () => this.showOverlay());
    this.player.on('ended', () => this.saveProgress(true));
    this.showOverlay();
  }

  /** Jumps to the saved position (unless finished or right at the start). */
  private resume(): void {
    if (!this.profileId || !this.video) return;
    this.rest.getProgress(this.profileId, this.video.key).subscribe({
      next: (progress) => {
        if (!progress.completed && progress.position > this.MIN_RESUME) {
          this.player?.currentTime(progress.position);
        }
        this.lastSavedPosition = progress.position;
      },
      error: () => { } // 404 = never watched, start at 0
    });
  }

  /** PUTs the current position (throttled unless forced). */
  private saveProgress(force: boolean = false): void {
    if (!this.player || !this.profileId || !this.video) return;

    const position = Math.floor(this.player.currentTime() ?? 0);
    const now = Date.now();
    if (position <= 0 || position === this.lastSavedPosition) return;
    if (!force && now - this.lastSavedAt < this.SAVE_INTERVAL) return;

    this.lastSavedAt = now;
    this.lastSavedPosition = position;
    this.rest.saveProgress(this.profileId, this.video.key, position).subscribe({
      next: () => this.videoService.continueWatchingStale = true,
      error: (err) => console.warn('Progress could not be saved', err)
    });
  }

  ngOnDestroy(): void {
    this.saveProgress(true);
    clearTimeout(this.hideOverlayTimeout);
    this.player?.dispose();
  }
}
