import { Injectable, computed, inject, signal } from '@angular/core';
import { BehaviorSubject, Observable, catchError, finalize, shareReplay, throwError } from 'rxjs';
import { RestService } from './rest.service';
import { ProfileService } from './profile.service';
import { ErrorService } from './error.service';

import * as Interfaces from '../interfaces';

@Injectable({
  providedIn: 'root',
})
export class VideoService {
  private appLoadingSubject = new BehaviorSubject<boolean>(true);
  readonly appLoading$ = this.appLoadingSubject.asObservable();
  /** The film list could not be loaded (as opposed to: there are no films). */
  readonly loadFailed = signal(false);

  private videoLoadingSubject = new BehaviorSubject<boolean>(false);
  readonly videoLoading$ = this.videoLoadingSubject.asObservable();

  private videoData: Interfaces.Video[] = [];
  private videosLoading: boolean = false;
  private categories$: Observable<Interfaces.Category[]> | null = null;

  /** Watchlist ("My list") of the selected profile. */
  readonly watchlist = signal<Interfaces.Video[]>([]);
  readonly watchlistKeys = computed(() => new Set(this.watchlist().map((video) => video.key)));
  readonly updatingViewList = signal(false);

  /** Unfinished films / next episodes of the selected profile. */
  readonly continueWatching = signal<Interfaces.ContinueWatchingItem[]>([]);
  /** Set after watching, so the list is reloaded next time it is shown. */
  private continueWatchingStale: boolean = true;
  /** Positions still being saved; the list is only reloaded once they arrived. */
  private pendingSaves: number = 0;
  private refreshAfterSave: boolean = false;

  private readonly rest = inject(RestService);
  private readonly error = inject(ErrorService);
  private readonly profileService = inject(ProfileService);

  constructor() {
    this.profileService.currentProfile$.subscribe((profile) => {
      if (profile?.id) {
        this.loadWatchlist(profile.id);
        this.loadContinueWatching(profile.id);
      } else {
        this.watchlist.set([]);
        this.continueWatching.set([]);
      }
    });
  }

  /** Loads film list once (or again if forced), ends app loading. */
  fetchVideoData(forceReload: boolean = false): void {
    if (this.videosLoading) return;
    if (this.videoData.length > 0 && !forceReload) {
      this.setAppLoading(false);
      return;
    }

    this.videosLoading = true;
    this.rest.getVideos().pipe(finalize(() => this.videosLoading = false)).subscribe({
      next: (data: Interfaces.Video[]) => {
        this.videoData = data;
        this.loadFailed.set(false);
        setTimeout(() => this.setAppLoading(false), 1000);
      },
      error: (err) => {
        this.error.handleError(err);
        this.loadFailed.set(true);
        this.setAppLoading(false);
      }
    });
  }

  /** Loads the film list again after a failure. */
  retryVideoData(): void {
    this.setAppLoading(true);
    this.fetchVideoData(true);
  }

  /** Categories in display order (loaded once per session). */
  getCategories(): Observable<Interfaces.Category[]> {
    if (!this.categories$) {
      this.categories$ = this.rest.getCategories().pipe(
        catchError((err) => {
          this.categories$ = null; // retry next time
          return throwError(() => err);
        }),
        shareReplay(1)
      );
    }
    return this.categories$;
  }

  /** Loads watchlist of profile. */
  loadWatchlist(profileId: number): void {
    this.rest.getWatchlist(profileId).subscribe({
      next: (videos) => {
        if (this.isCurrentProfile(profileId)) this.watchlist.set(videos);
      },
      error: (err) => this.error.handleError(err)
    });
  }

  /** Loads "continue watching" of profile. */
  loadContinueWatching(profileId: number): void {
    this.continueWatchingStale = false;
    this.rest.getContinueWatching(profileId).subscribe({
      next: (items) => {
        if (this.isCurrentProfile(profileId)) this.continueWatching.set(items);
      },
      error: (err) => console.warn('Continue watching could not be loaded', err)
    });
  }

  /** Saves the watch position (seconds) of a profile. */
  saveProgress(profileId: number, videoKey: string, position: number): void {
    this.pendingSaves++;
    this.rest.saveProgress(profileId, videoKey, position)
      .pipe(finalize(() => {
        this.pendingSaves--;
        this.continueWatchingStale = true;
        if (this.refreshAfterSave && this.pendingSaves === 0) this.refreshContinueWatching();
      }))
      .subscribe({ error: (err) => console.warn('Progress could not be saved', err) });
  }

  /** Reloads "continue watching" if something was watched since (after a running save has arrived). */
  refreshContinueWatching(): void {
    this.refreshAfterSave = this.pendingSaves > 0;
    if (this.refreshAfterSave) return;
    const profileId = this.profileService.currentProfileSubject.value?.id;
    if (profileId && this.continueWatchingStale) this.loadContinueWatching(profileId);
  }

  /** False if the profile was switched while a request was running. */
  private isCurrentProfile(profileId: number): boolean {
    return this.profileService.currentProfileSubject.value?.id === profileId;
  }

  /** True if video is on the watchlist of the selected profile. */
  isOnWatchlist(video: Interfaces.Video | null | undefined): boolean {
    return !!video && this.watchlistKeys().has(video.key);
  }

  /** Adds/removes video from the watchlist of the selected profile. */
  toggleVideoInViewList(video: Interfaces.Video): void {
    const profileId = this.profileService.currentProfileSubject.value?.id;
    if (!profileId || this.updatingViewList()) return;

    const onList = this.isOnWatchlist(video);
    const request = onList
      ? this.rest.removeFromWatchlist(profileId, video.key)
      : this.rest.addToWatchlist(profileId, video.key);

    this.updatingViewList.set(true);
    request.subscribe({
      next: () => {
        this.watchlist.update((list) => onList ? list.filter((v) => v.key !== video.key) : [video, ...list]);
        this.updatingViewList.set(false);
      },
      error: (err) => {
        this.error.handleError(err);
        this.updatingViewList.set(false);
      }
    });
  }

  /** Fades audio of video element in or out. */
  fadeAudio(videoElement: HTMLVideoElement, fadeIn: boolean) {
    const fadeSteps = 50;
    const fadeInterval = (fadeIn ? 1000 : 50) / fadeSteps;
    const volumeStep = 1 / fadeSteps;

    if (fadeIn) {
      videoElement.muted = false;
      let currentVolume = 0;
      videoElement.volume = currentVolume;

      const fadeInInterval = setInterval(() => {
        if (currentVolume < 1) {
          currentVolume += volumeStep;
          videoElement.volume = Math.min(currentVolume, 1);
        } else {
          clearInterval(fadeInInterval);
        }
      }, fadeInterval);
    } else {
      let currentVolume = videoElement.volume;

      const fadeOutInterval = setInterval(() => {
        if (currentVolume > 0) {
          currentVolume -= volumeStep;
          videoElement.volume = Math.max(currentVolume, 0);
        } else {
          clearInterval(fadeOutInterval);
          videoElement.muted = true;
        }
      }, fadeInterval);
    }
  }

  setAppLoading(isLoading: boolean): void {
    this.appLoadingSubject.next(isLoading);
  }

  setVideoLoading(isLoading: boolean): void {
    this.videoLoadingSubject.next(isLoading);
  }

  /** All films. */
  getVideoData(): Interfaces.Video[] {
    return this.videoData;
  }

  /** Thumbnails of all films (for the slideshow background). */
  getThumbnailUrls(): string[] {
    return this.videoData.map((video) => video.thumbnail_url).filter((url): url is string => !!url);
  }

  /** Films of a category (category key). */
  getVideoDataByCategory(category: string): Interfaces.Video[] {
    return this.videoData.filter((video) => video.categories.includes(category));
  }

  /** Drops cached films (e.g. after logout). */
  clear(): void {
    this.videoData = [];
    this.loadFailed.set(false);
    this.watchlist.set([]);
    this.categories$ = null;
    this.continueWatching.set([]);
  }
}
