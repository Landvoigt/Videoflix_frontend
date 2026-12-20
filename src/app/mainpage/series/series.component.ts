import { Component, ChangeDetectionStrategy, OnInit, inject, signal } from '@angular/core';
import { forkJoin, of, catchError } from 'rxjs';
import { SeriesCardComponent } from '../../series-card/series-card.component';
import { EmptyStateComponent } from '../../empty-state/empty-state.component';
import { ErrorService } from '../../services/error.service';
import { VideoService } from '../../services/video.service';
import { CatalogSection, groupByCategory } from '../../utils/catalog';

import * as Interfaces from '../../interfaces';

/** Series, "Trending" (no category) first, then one section per category. */
@Component({
  selector: 'app-series',
  imports: [SeriesCardComponent, EmptyStateComponent],
  templateUrl: './series.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './series.component.scss'
})
export class SeriesComponent implements OnInit {
  readonly sections = signal<CatalogSection<Interfaces.Series>[]>([]);
  readonly loading = signal(true);
  readonly failed = signal(false);

  private readonly error = inject(ErrorService);
  private readonly videoService = inject(VideoService);

  ngOnInit(): void {
    this.load();
  }

  /** Loads series and categories, groups them. */
  load(): void {
    this.loading.set(true);
    this.failed.set(false);
    forkJoin({
      series: this.videoService.getSeries(),
      categories: this.videoService.getCategories().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ series, categories }) => {
        this.sections.set(groupByCategory(series, categories));
        this.loading.set(false);
      },
      error: (err) => {
        this.error.handleError(err);
        this.failed.set(true);
        this.loading.set(false);
      }
    });
  }
}
