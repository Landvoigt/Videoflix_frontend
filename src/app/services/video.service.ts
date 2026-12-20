import { Injectable, computed, inject, signal } from '@angular/core';
import { BehaviorSubject, Observable, catchError, finalize, shareReplay, tap, throwError } from 'rxjs';
import { RestService } from './rest.service';
import { ProfileService } from './profile.service';
import { ErrorService } from './error.service';

import * as Interfaces from '../interfaces';

/** Catalog (films, series, categories) and the watchlist of the selected profile. */
@Injectable({
  providedIn: 'root',
})
export class VideoService {
  private appLoadingSubject = new BehaviorSubject<boolean>(true);
  readonly appLoading$ = this.appLoadingSubject.asObservable();
  /** The film list could not be loaded (as opposed to: there are no films). */
  readonly loadFailed = signal(false);

  /** All films. */
  readonly films = signal<Interfaces.Video[]>([]);
  private filmsLoading: boolean = false;
  /** The stream links of the films expire after some hours, and new films may have been added. */
  private readonly MAX_AGE: number = 60 * 60 * 1000;
  private filmsLoadedAt: number = 0;

  /** All series, once loaded by `getSeries`. */
  readonly series = signal<Interfaces.Series[]>([]);
  private series$: Observable<Interfaces.Series[]> | null = null;
  private categories$: Observable<Interfaces.Category[]> | null = null;

  /** Watchlist of the selected profile. */
  readonly watchlist = signal<Interfaces.Video[]>([]);
  readonly watchlistKeys = computed(() => new Set(this.watchlist().map((video) => video.key)));
  readonly updatingWatchlist = signal(false);

  private readonly rest = inject(RestService);
  private readonly error = inject(ErrorService);
  private readonly profileService = inject(ProfileService);

  constructor() {
    this.profileService.currentProfile$.subscribe((profile) => {
      if (profile?.id) {
        this.loadWatchlist(profile.id);
      } else {
        this.watchlist.set([]);
      }
    });
  }

  /** Loads the films once (or the whole catalog again if forced), ends app loading. Old films are refreshed in the background. */
  fetchFilms(forceReload: boolean = false): void {
    if (forceReload) this.forgetCatalog();
    if (this.films().length > 0) this.setAppLoading(false);
    if (this.filmsLoading || !this.filmsOutdated) return;

    this.filmsLoading = true;
    this.rest.getVideos().pipe(finalize(() => this.filmsLoading = false)).subscribe({
      next: (films) => this.showFilms(films),
      error: (err) => this.films().length ? console.warn('Films could not be refreshed', err) : this.showFailure(err)
    });
  }

  /** For pages that show films: a new list in the background if theirs is old. Failed or empty lists are not asked for again. */
  refreshOldFilms(): void {
    if (this.films().length) this.fetchFilms();
  }

  private get filmsOutdated(): boolean {
    return !this.films().length || Date.now() - this.filmsLoadedAt > this.MAX_AGE;
  }

  private showFilms(films: Interfaces.Video[]): void {
    if (this.films().length) this.series$ = this.categories$ = null; // as old as the films
    this.films.set(films);
    this.filmsLoadedAt = Date.now();
    this.finishLoading(false);
  }

  private showFailure(error: unknown): void {
    this.error.handleError(error);
    this.finishLoading(true);
  }

  private finishLoading(failed: boolean): void {
    this.loadFailed.set(failed);
    this.setAppLoading(false);
  }

  /** Films, series and categories are loaded again when needed. */
  private forgetCatalog(): void {
    this.films.set([]);
    this.series.set([]);
    this.series$ = null;
    this.categories$ = null;
    this.loadFailed.set(false);
  }

  /** Loads the films again after a failure. */
  retryFilms(): void {
    this.setAppLoading(true);
    this.fetchFilms(true);
  }

  /** All series (loaded once). */
  getSeries(): Observable<Interfaces.Series[]> {
    this.series$ ??= this.rest.getSeries().pipe(
      tap((series) => this.series.set(series)),
      catchError((err) => {
        this.series$ = null; // retry next time
        return throwError(() => err);
      }),
      shareReplay(1)
    );
    return this.series$;
  }

  /** Title of a series by key (empty until the series are loaded). */
  seriesTitle(key: string | null): string {
    return this.series().find((series) => series.key === key)?.title ?? '';
  }

  /** Categories in display order (loaded once). */
  getCategories(): Observable<Interfaces.Category[]> {
    this.categories$ ??= this.rest.getCategories().pipe(
      catchError((err) => {
        this.categories$ = null; // retry next time
        return throwError(() => err);
      }),
      shareReplay(1)
    );
    return this.categories$;
  }

  /** Loads watchlist of profile. */
  loadWatchlist(profileId: number): void {
    this.rest.getWatchlist(profileId).subscribe({
      next: (videos) => {
        if (this.profileService.currentProfileSubject.value?.id === profileId) this.watchlist.set(videos);
      },
      error: (err) => this.error.handleError(err)
    });
  }

  /** True if video is on the watchlist of the selected profile. */
  isOnWatchlist(video: Interfaces.Video | null | undefined): boolean {
    return !!video && this.watchlistKeys().has(video.key);
  }

  /** Adds/removes video from the watchlist of the selected profile. */
  toggleWatchlist(video: Interfaces.Video): void {
    const profileId = this.profileService.currentProfileSubject.value?.id;
    if (!profileId || this.updatingWatchlist()) return;

    const onList = this.isOnWatchlist(video);
    const request = onList
      ? this.rest.removeFromWatchlist(profileId, video.key)
      : this.rest.addToWatchlist(profileId, video.key);

    this.updatingWatchlist.set(true);
    request.pipe(finalize(() => this.updatingWatchlist.set(false))).subscribe({
      next: () => this.watchlist.update((list) => onList ? list.filter((v) => v.key !== video.key) : [video, ...list]),
      error: (err) => this.error.handleError(err)
    });
  }

  setAppLoading(isLoading: boolean): void {
    this.appLoadingSubject.next(isLoading);
  }

  /** Drops everything that depends on the user (after logout). */
  clear(): void {
    this.forgetCatalog();
    this.watchlist.set([]);
  }
}
