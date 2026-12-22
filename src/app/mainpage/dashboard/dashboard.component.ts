import { Component, ChangeDetectionStrategy, OnInit, computed, inject } from '@angular/core';
import { HeroComponent } from '../../hero/hero.component';
import { VideoRowComponent } from '../../video-row/video-row.component';
import { EmptyStateComponent } from '../../empty-state/empty-state.component';
import { MazeTransitionComponent } from '../../maze-transition/maze-transition.component';
import { VideoService } from '../../services/video.service';
import { ProgressService } from '../../services/progress.service';
import { NavigationService } from '../../services/navigation.service';
import { episodeLabel } from '../../utils/episodes';
import { durationSeconds, formatDuration } from '../../utils/format';

import * as Interfaces from '../../interfaces';

/** Start page: preview of a random film, "continue watching", newest films and series, the watchlist. */
@Component({
  selector: 'app-dashboard',
  imports: [HeroComponent, VideoRowComponent, EmptyStateComponent, MazeTransitionComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class DashboardComponent implements OnInit {
  readonly formatDuration = formatDuration;
  /** Films in the row of new ones. */
  private readonly NEWEST: number = 10;
  /** At most this many per row; the pages Films, Series and Watchlist show everything. */
  private readonly ROW_LIMIT: number = 30;

  /** Film shown in the big preview. */
  heroFilm?: Interfaces.Video;

  private readonly nav = inject(NavigationService);
  readonly videoService = inject(VideoService);
  readonly progress = inject(ProgressService);

  /** The newest films (the row "Films" has all of them). */
  readonly newestFilms = computed(() => newestFirst(this.videoService.films()).slice(0, this.NEWEST));
  /** Films A to Z. */
  readonly filmsByTitle = computed(() => [...this.videoService.films()].sort((a, b) => a.title.localeCompare(b.title)).slice(0, this.ROW_LIMIT));
  /** Newest first. */
  readonly newestSeries = computed(() => newestFirst(this.videoService.series()).slice(0, this.ROW_LIMIT));
  readonly watchlistRow = computed(() => this.videoService.watchlist().slice(0, this.ROW_LIMIT));
  readonly continueRow = computed(() => this.progress.continueWatching().slice(0, this.ROW_LIMIT));

  /** Nothing to show in the big preview, but there are rows. */
  readonly onlyRows = computed(() => !this.videoService.loadFailed() && (this.newestSeries().length > 0 || this.progress.continueWatching().length > 0));

  /** Picks a random preview, refreshes "continue watching", loads the series. */
  ngOnInit(): void {
    this.videoService.refreshOldFilms();
    const films = this.videoService.films();
    this.heroFilm = films[Math.floor(Math.random() * films.length)];
    this.progress.refresh();
    this.videoService.getSeries().subscribe({ error: (err) => console.warn('Series could not be loaded', err) });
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

  /** Watched share of an entry in percent (0 while duration unknown). */
  progressPercent(item: Interfaces.ContinueWatchingItem): number {
    const total = durationSeconds(item.video.duration);
    return total ? Math.min(100, Math.round(item.position / total * 100)) : 0;
  }
}

function newestFirst<T extends { created_at: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => b.created_at.localeCompare(a.created_at));
}
