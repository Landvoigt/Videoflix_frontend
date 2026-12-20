import { Component, ChangeDetectionStrategy, OnInit, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NavbarComponent } from '../navbar/navbar.component';
import { FooterComponent } from '../footer/footer.component';
import { RestService } from '../services/rest.service';
import { ErrorService } from '../services/error.service';
import { NavigationService } from '../services/navigation.service';
import { VideoService } from '../services/video.service';
import { ProfileService } from '../services/profile.service';
import { ProgressService } from '../services/progress.service';
import { pageTitle } from '../services/title.strategy';
import { episodeLabel } from '../utils/episodes';
import { durationSeconds, formatDuration } from '../utils/format';

import * as Interfaces from '../interfaces';

/** Series page: info, season tabs and episode list. */
@Component({
  selector: 'app-series-detail',
  imports: [RouterLink, NavbarComponent, FooterComponent],
  templateUrl: './series-detail.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './series-detail.component.scss'
})
export class SeriesDetailComponent implements OnInit {
  readonly formatDuration = formatDuration;
  readonly episodeLabel = episodeLabel;

  readonly series = signal<Interfaces.SeriesDetail | null>(null);
  readonly selectedSeason = signal<number>(1);
  readonly loading = signal(true);

  /** Season numbers in order. */
  readonly seasons = computed(() =>
    [...new Set((this.series()?.episodes ?? []).map((episode) => episode.season_number ?? 1))].sort((a, b) => a - b)
  );

  /** Episodes of the selected season. */
  readonly episodes = computed(() =>
    (this.series()?.episodes ?? []).filter((episode) => (episode.season_number ?? 1) === this.selectedSeason())
  );

  /** Episode to continue with (from "continue watching"), else the first one. */
  readonly nextEpisode = computed(() => {
    const series = this.series();
    if (!series) return null;
    const resume = this.progress.continueWatching().find((item) => item.video.series === series.key);
    return resume?.video ?? series.episodes[0] ?? null;
  });

  /** True if the profile already started this series. */
  readonly started = computed(() => {
    const series = this.series();
    return !!series && this.progress.continueWatching().some((item) => item.video.series === series.key);
  });

  private readonly route = inject(ActivatedRoute);
  private readonly rest = inject(RestService);
  private readonly error = inject(ErrorService);
  private readonly title = inject(Title);
  readonly progress = inject(ProgressService);
  readonly videoService = inject(VideoService);
  private readonly nav = inject(NavigationService);
  private readonly profile = toSignal(inject(ProfileService).currentProfile$);

  constructor() {
    // what was watched of the shown season (once the profile is known)
    effect(() => {
      const keys = this.episodes().map((episode) => episode.key);
      if (this.profile()) untracked(() => this.progress.load(keys));
    });
  }

  /** Loads the series (the navbar restores the selected profile after a reload). */
  ngOnInit(): void {
    this.progress.refresh();
    this.rest.getSeriesDetail(this.route.snapshot.paramMap.get('key')!).subscribe({
      next: (series) => {
        this.series.set(series);
        this.title.setTitle(pageTitle(series.title));
        const resume = this.nextEpisode();
        this.selectedSeason.set(resume?.season_number ?? this.seasons()[0] ?? 1);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.handleError(err);
        this.nav.seriesOverview();
      }
    });
  }

  /** Plays an episode. */
  play(episode: Interfaces.Video | null): void {
    if (episode) this.nav.watch(episode.key);
  }

  /** Watched share of an episode in percent. */
  watchedPercent(episode: Interfaces.Video): number {
    const saved = this.progress.positions()[episode.key];
    if (!saved) return 0;
    return saved.completed ? 100 : Math.min(100, saved.position / (durationSeconds(episode.duration) || Infinity) * 100);
  }
}
