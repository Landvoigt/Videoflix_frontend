import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, concat, finalize, forkJoin, map, of, switchMap, tap, throwError } from 'rxjs';
import { AlertService } from './alert.service';
import { ErrorService } from './error.service';
import { ProfileService } from './profile.service';
import { RestService } from './rest.service';
import { durationSeconds } from '../utils/format';

import * as Interfaces from '../interfaces';

/** Saved position of one video, to restore it later. */
interface SavedPosition {
  key: string;
  progress: Interfaces.WatchProgress;
}

/** What the selected profile has watched: "continue watching" and the position in single videos. */
@Injectable({
  providedIn: 'root'
})
export class ProgressService {
  /** Unfinished films / next episodes. */
  readonly continueWatching = signal<Interfaces.ContinueWatchingItem[]>([]);
  /** Positions by video key as far as loaded; null = never watched. */
  readonly positions = signal<Record<string, Interfaces.WatchProgress | null>>({});

  /** Set after watching, so the list is reloaded next time it is shown. */
  private stale: boolean = true;
  /** Positions still being saved; the list is only reloaded once they arrived. */
  private pendingSaves: number = 0;
  private refreshAfterSave: boolean = false;

  private readonly rest = inject(RestService);
  private readonly error = inject(ErrorService);
  private readonly alert = inject(AlertService);
  private readonly profileService = inject(ProfileService);

  constructor() {
    let profileId: number | undefined;
    this.profileService.currentProfile$.subscribe((profile) => {
      if (profile?.id === profileId) return;
      profileId = profile?.id;
      this.continueWatching.set([]);
      this.positions.set({});
      this.stale = true;
      this.refresh();
    });
  }

  /** Reloads "continue watching" if something was watched since (after a running save has arrived). */
  refresh(): void {
    this.refreshAfterSave = this.pendingSaves > 0;
    const profileId = this.profileId;
    if (this.refreshAfterSave || !profileId || !this.stale) return;

    this.stale = false;
    this.rest.getContinueWatching(profileId).subscribe({
      next: (items) => {
        if (this.profileId === profileId) this.continueWatching.set(items);
      },
      error: (err) => {
        this.stale = true;
        console.warn('Continue watching could not be loaded', err);
      }
    });
  }

  /** Saved position of a video; null if it was never watched. */
  get(videoKey: string): Observable<Interfaces.WatchProgress | null> {
    const profileId = this.profileId;
    if (!profileId) return of(null);
    return this.rest.getProgress(profileId, videoKey).pipe(
      catchError((error) => this.neverWatched(error) ? of(null) : throwError(() => error)),
      map((progress) => {
        if (this.profileId === profileId) this.remember(videoKey, progress);
        return progress;
      })
    );
  }

  /** Loads the positions of these videos unless already known. */
  load(videoKeys: string[]): void {
    for (const key of videoKeys.filter((videoKey) => !(videoKey in this.positions()))) {
      this.get(key).subscribe({ error: (err) => console.warn('Progress could not be loaded', err) });
    }
  }

  /** True if the video was watched to the end. */
  isWatched(videoKey: string): boolean {
    return !!this.positions()[videoKey]?.completed;
  }

  /** Watched share of a video in percent (0 = not started or not loaded yet). */
  watchedPercent(video: Interfaces.Video): number {
    const saved = this.positions()[video.key];
    if (!saved) return 0;
    const duration = durationSeconds(video.duration) || Infinity;
    return saved.completed ? 100 : Math.min(100, saved.position / duration * 100);
  }

  /** Saves the position (seconds) of a video. */
  save(videoKey: string, position: number): void {
    const profileId = this.profileId;
    if (!profileId) return;

    this.pendingSaves++;
    this.rest.saveProgress(profileId, videoKey, position)
      .pipe(finalize(() => {
        this.pendingSaves--;
        this.stale = true;
        if (this.refreshAfterSave && this.pendingSaves === 0) this.refresh();
      }))
      .subscribe({
        next: (progress) => {
          if (this.profileId === profileId) this.remember(videoKey, progress);
        },
        error: (err) => console.warn('Progress could not be saved', err)
      });
  }

  /**
   * Removes an entry from "continue watching", with undo. The backend derives the list from the saved
   * positions, so these are deleted. For a series that means all its episodes: otherwise the next or
   * previous episode would take the place of the removed one.
   */
  remove(item: Interfaces.ContinueWatchingItem, title: string): void {
    const profileId = this.profileId;
    if (!profileId) return;

    this.continueWatching.update((items) => items.filter((other) => other.video.key !== item.video.key));
    this.savedPositions(item.video).pipe(switchMap((saved) => this.deletePositions(profileId, saved))).subscribe({
      next: (deleted) => {
        this.alert.showAlert(`"${title}" was removed.`, 'success', { label: 'Undo', run: () => this.restore(profileId, deleted) });
      },
      error: (err) => {
        this.error.handleError(err);
        this.reload();
      }
    });
  }

  /** Forgets every saved position of the selected profile ("continue watching" is empty afterwards). */
  clearHistory(): Observable<void> {
    const profileId = this.profileId;
    if (!profileId) return of(undefined);
    return this.rest.clearProgress(profileId).pipe(tap(() => {
      if (this.profileId !== profileId) return;
      this.continueWatching.set([]);
      this.positions.set({});
    }));
  }

  /** Deletes these positions, emits them afterwards. */
  private deletePositions(profileId: number, saved: SavedPosition[]): Observable<SavedPosition[]> {
    if (!saved.length) return of(saved);
    return forkJoin(saved.map(({ key }) => this.rest.deleteProgress(profileId, key))).pipe(
      tap(() => saved.forEach(({ key }) => this.remember(key, null))),
      map(() => saved)
    );
  }

  /** Writes removed positions back, oldest first, so the order of the list stays the same. */
  private restore(profileId: number, saved: SavedPosition[]): void {
    if (this.profileId !== profileId) return;
    const oldestFirst = [...saved].sort((a, b) => a.progress.updated_at.localeCompare(b.progress.updated_at));

    concat(...oldestFirst.map(({ key, progress }) => this.rest.saveProgress(profileId, key, progress.position).pipe(
      map((restored) => this.remember(key, restored))
    ))).pipe(finalize(() => this.reload())).subscribe({ error: (err) => this.error.handleError(err) });
  }

  /** Existing positions of a film, or of all episodes if the video belongs to a series. */
  private savedPositions(video: Interfaces.Video): Observable<SavedPosition[]> {
    const keys$ = video.series
      ? this.rest.getSeriesDetail(video.series).pipe(map((series) => series.episodes.map((episode) => episode.key)))
      : of([video.key]);

    return keys$.pipe(
      switchMap((keys) => forkJoin(keys.map((key) => this.get(key).pipe(map((progress) => ({ key, progress })))))),
      map((all) => all.filter((entry): entry is SavedPosition => entry.progress !== null))
    );
  }

  private reload(): void {
    this.stale = true;
    this.refresh();
  }

  private remember(videoKey: string, progress: Interfaces.WatchProgress | null): void {
    this.positions.update((positions) => ({ ...positions, [videoKey]: progress }));
  }

  private get profileId(): number | undefined {
    return this.profileService.currentProfileSubject.value?.id;
  }

  /** The backend answers 404 if this profile has no position for the video yet. */
  private neverWatched(error: unknown): boolean {
    return error instanceof HttpErrorResponse && error.status === 404;
  }
}
