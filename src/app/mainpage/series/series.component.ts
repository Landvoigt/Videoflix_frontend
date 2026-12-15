import { Component, ChangeDetectionStrategy, OnInit, inject, signal } from '@angular/core';
import { forkJoin, of, catchError } from 'rxjs';
import { RestService } from '../../services/rest.service';
import { ErrorService } from '../../services/error.service';
import { NavigationService } from '../../services/navigation.service';
import { VideoService } from '../../services/video.service';
import { CatalogSection, groupByCategory } from '../../utils/catalog';

import * as Interfaces from '../../interfaces';

/** Series, "Trending" (no category) first, then one section per category; a click opens the series page. */
@Component({
  selector: 'app-series',
  imports: [],
  templateUrl: './series.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './series.component.scss'
})
export class SeriesComponent implements OnInit {
  readonly sections = signal<CatalogSection<Interfaces.Series>[]>([]);
  readonly loading = signal(true);

  private readonly rest = inject(RestService);
  private readonly error = inject(ErrorService);
  private readonly videoService = inject(VideoService);
  readonly nav = inject(NavigationService);

  /** Loads series and categories, groups them. */
  ngOnInit(): void {
    forkJoin({
      series: this.rest.getSeries(),
      categories: this.videoService.getCategories().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ series, categories }) => {
        this.sections.set(groupByCategory(series, categories));
        this.loading.set(false);
      },
      error: (err) => {
        this.error.handleError(err);
        this.loading.set(false);
      }
    });
  }

  /** "2 seasons · 14 episodes". */
  counts(series: Interfaces.Series): string {
    const seasons = `${series.season_count} ${series.season_count === 1 ? 'season' : 'seasons'}`;
    const episodes = `${series.episode_count} ${series.episode_count === 1 ? 'episode' : 'episodes'}`;
    return `${seasons} · ${episodes}`;
  }
}
