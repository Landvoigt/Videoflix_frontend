import { Component, ChangeDetectionStrategy, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

import * as Interfaces from '../interfaces';

/** Series with thumbnail, title and number of seasons/episodes; opens the series page. */
@Component({
  selector: 'app-series-card',
  imports: [RouterLink],
  templateUrl: './series-card.component.html',
  styleUrl: './series-card.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  host: { class: 'block min-w-0' }
})
export class SeriesCardComponent {
  @Input({ required: true }) series!: Interfaces.Series;

  /** "2 seasons · 14 episodes". */
  get counts(): string {
    const count = (number: number, noun: string) => `${number} ${noun}${number === 1 ? '' : 's'}`;
    return `${count(this.series.season_count, 'season')} · ${count(this.series.episode_count, 'episode')}`;
  }
}
