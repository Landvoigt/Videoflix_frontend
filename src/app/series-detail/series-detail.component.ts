import { ChangeDetectorRef, Component, ChangeDetectionStrategy, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NavbarComponent } from '../navbar/navbar.component';
import { FooterComponent } from '../footer/footer.component';
import { RestService } from '../services/rest.service';
import { ErrorService } from '../services/error.service';
import { NavigationService } from '../services/navigation.service';
import { ProfileService } from '../services/profile.service';
import { VideoService } from '../services/video.service';
import { StorageService } from '../services/storage.service';
import { formatDuration } from '../utils/format';

import * as Interfaces from '../interfaces';

/** Series page: info, season tabs and episode list. */
@Component({
  selector: 'app-series-detail',
  imports: [NavbarComponent, FooterComponent],
  templateUrl: './series-detail.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './series-detail.component.scss'
})
export class SeriesDetailComponent implements OnInit {
  readonly formatDuration = formatDuration;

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
    const resume = this.videoService.continueWatching().find((item) => item.video.series === series.key);
    return resume?.video ?? series.episodes[0] ?? null;
  });

  /** True if the profile already started this series. */
  readonly started = computed(() => {
    const series = this.series();
    return !!series && this.videoService.continueWatching().some((item) => item.video.series === series.key);
  });

  closeMenu: boolean = false;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly route = inject(ActivatedRoute);
  private readonly rest = inject(RestService);
  private readonly error = inject(ErrorService);
  private readonly profileService = inject(ProfileService);
  private readonly storage = inject(StorageService);
  readonly videoService = inject(VideoService);
  readonly nav = inject(NavigationService);

  /** Loads the series; after a reload also the selected profile. */
  ngOnInit(): void {
    const key = this.route.snapshot.paramMap.get('key');
    if (!key) {
      this.nav.main();
      return;
    }

    if (!this.profileService.profileSelected && this.profileService.storedProfileId) {
      this.profileService.restoreProfile().subscribe({ error: () => { } });
    } else {
      this.videoService.refreshContinueWatching();
    }

    this.rest.getSeriesDetail(key).subscribe({
      next: (series) => {
        this.series.set(series);
        const resume = this.nextEpisode();
        this.selectedSeason.set(resume?.season_number ?? this.seasons()[0] ?? 1);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.handleError(err);
        this.nav.main();
      }
    });
  }

  /** Back to the series overview of the main page. */
  backToOverview(): void {
    this.storage.set('currentPage', 'series');
    this.nav.main();
  }

  /** Plays an episode. */
  play(episode: Interfaces.Video | null): void {
    if (episode) this.nav.watch(episode.key);
  }

  /** "S1:E3". */
  episodeLabel(episode: Interfaces.Video): string {
    return `S${episode.season_number}:E${episode.episode_number}`;
  }

  /** Pulses `closeMenu` so the navbar closes its menus. */
  closeUserMenu() {
    this.closeMenu = true;
    setTimeout(() => {
      this.closeMenu = false;
      this.cdr.detectChanges();
    }, 10);
  }
}
