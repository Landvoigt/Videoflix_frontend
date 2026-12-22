import { Component, ChangeDetectionStrategy, OnInit, computed, inject, signal } from '@angular/core';
import { VideoComponent } from '../../video/video.component';
import { SeriesCardComponent } from '../../series-card/series-card.component';
import { EmptyStateComponent } from '../../empty-state/empty-state.component';
import { SearchService } from '../../services/search.service';
import { VideoService } from '../../services/video.service';
import { search } from '../../utils/search';

/** Films and series matching what is typed into the navbar. */
@Component({
  selector: 'app-search',
  imports: [VideoComponent, SeriesCardComponent, EmptyStateComponent],
  templateUrl: './search.component.html',
  styleUrl: './search.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class SearchComponent implements OnInit {
  private readonly videoService = inject(VideoService);

  readonly query = inject(SearchService).query;
  private readonly categoryNames = signal<Record<string, string>>({});

  readonly films = computed(() => search(this.videoService.films(), this.query(), this.categoryNames()));
  readonly series = computed(() => search(this.videoService.series(), this.query(), this.categoryNames()));

  /** Loads what is searched besides the films. */
  ngOnInit(): void {
    this.videoService.getSeries().subscribe({ error: (err) => console.warn('Series could not be loaded', err) });
    this.videoService.getCategories().subscribe({
      next: (categories) => this.categoryNames.set(Object.fromEntries(categories.map(({ key, name }) => [key, name]))),
      error: (err) => console.warn('Categories could not be loaded', err)
    });
  }
}
