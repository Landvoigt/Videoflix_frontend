import { Component, ChangeDetectionStrategy, OnInit, inject, signal } from '@angular/core';
import { VideoRowComponent } from '../../video-row/video-row.component';
import { EmptyCatalogComponent } from '../../empty-catalog/empty-catalog.component';
import { VideoService } from '../../services/video.service';
import { CatalogSection, groupByCategory } from '../../utils/catalog';

import * as Interfaces from '../../interfaces';

/** Films, "Trending" (no category) first, then one section per category. */
@Component({
  selector: 'app-films',
  imports: [VideoRowComponent, EmptyCatalogComponent],
  templateUrl: './films.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './films.component.scss'
})
export class FilmsComponent implements OnInit {
  readonly sections = signal<CatalogSection<Interfaces.Video>[]>([]);
  readonly loading = signal(true);

  private readonly videoService = inject(VideoService);

  /** Groups the cached films by category. */
  ngOnInit(): void {
    const films = this.videoService.getVideoData();

    this.videoService.getCategories().subscribe({
      next: (categories) => this.show(groupByCategory(films, categories)),
      error: () => this.show(groupByCategory(films, [])) // without categories everything is "Trending"
    });
  }

  private show(sections: CatalogSection<Interfaces.Video>[]): void {
    this.sections.set(sections);
    this.loading.set(false);
  }
}
