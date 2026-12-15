import { ChangeDetectorRef, Component, ChangeDetectionStrategy, OnInit, inject } from '@angular/core';
import { finalize } from 'rxjs';
import { RestService } from '../../services/rest.service';
import { ErrorService } from '../../services/error.service';
import { NavigationService } from '../../services/navigation.service';

import * as Interfaces from '../../interfaces';

/** Grid of all series; a click opens the series page. */
@Component({
  selector: 'app-series',
  imports: [],
  templateUrl: './series.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './series.component.scss'
})
export class SeriesComponent implements OnInit {
  series: Interfaces.Series[] = [];
  loading: boolean = true;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly rest = inject(RestService);
  private readonly error = inject(ErrorService);
  readonly nav = inject(NavigationService);

  /** Loads all series. */
  ngOnInit(): void {
    this.rest.getSeries()
      .pipe(finalize(() => {
        this.loading = false;
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: (series) => this.series = series,
        error: (err) => this.error.handleError(err)
      });
  }

  /** "2 seasons · 14 episodes". */
  counts(series: Interfaces.Series): string {
    const seasons = `${series.season_count} ${series.season_count === 1 ? 'season' : 'seasons'}`;
    const episodes = `${series.episode_count} ${series.episode_count === 1 ? 'episode' : 'episodes'}`;
    return `${seasons} · ${episodes}`;
  }
}
