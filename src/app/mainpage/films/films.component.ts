import { Component, ChangeDetectionStrategy, OnInit, computed, inject, signal } from '@angular/core';
import { VideoRowComponent } from '../../video-row/video-row.component';
import { EmptyStateComponent } from '../../empty-state/empty-state.component';
import { VideoService } from '../../services/video.service';
import { groupByCategory } from '../../utils/catalog';

import * as Interfaces from '../../interfaces';

/** Films, "Trending" (no category) first, then one row per category. */
@Component({
  selector: 'app-films',
  imports: [VideoRowComponent, EmptyStateComponent],
  templateUrl: './films.component.html',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class FilmsComponent implements OnInit {
  readonly videoService = inject(VideoService);

  /** null until loaded; without categories everything is "Trending". */
  private readonly categories = signal<Interfaces.Category[] | null>(null);
  readonly loading = computed(() => this.categories() === null);
  readonly sections = computed(() => groupByCategory(this.videoService.films(), this.categories() ?? []));

  ngOnInit(): void {
    this.videoService.refreshOldFilms();
    this.videoService.getCategories().subscribe({
      next: (categories) => this.categories.set(categories),
      error: () => this.categories.set([])
    });
  }
}
