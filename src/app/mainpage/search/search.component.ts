import { AfterViewInit, Component, ChangeDetectionStrategy, ElementRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { VideoComponent } from '../../video/video.component';
import { SeriesCardComponent } from '../../series-card/series-card.component';
import { EmptyStateComponent } from '../../empty-state/empty-state.component';
import { VideoService } from '../../services/video.service';
import { search } from '../../utils/search';

/** Searches films and series while typing; the query is part of the address (`/search?q=…`). */
@Component({
  selector: 'app-search',
  imports: [VideoComponent, SeriesCardComponent, EmptyStateComponent],
  templateUrl: './search.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './search.component.scss'
})
export class SearchComponent implements OnInit, AfterViewInit {
  @ViewChild('input') input!: ElementRef<HTMLInputElement>;

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly videoService = inject(VideoService);

  readonly query = signal(this.route.snapshot.queryParamMap.get('q') ?? '');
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

  ngAfterViewInit(): void {
    this.input.nativeElement.focus();
  }

  onInput(query: string): void {
    this.query.set(query);
    this.router.navigate([], { relativeTo: this.route, queryParams: { q: query.trim() || null }, replaceUrl: true });
  }

  clear(): void {
    this.onInput('');
    this.input.nativeElement.value = '';
    this.input.nativeElement.focus();
  }
}
