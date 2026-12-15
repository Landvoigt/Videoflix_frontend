import { ChangeDetectorRef, Component, ChangeDetectionStrategy, OnInit, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { DashboardComponent } from './dashboard/dashboard.component';
import { FilmsComponent } from './films/films.component';
import { WatchlistComponent } from './watchlist/watchlist.component';
import { SeriesComponent } from './series/series.component';
import { LoadingScreenComponent } from '../loading-screen/loading-screen.component';
import { MAIN_PAGES, MainPage, NavbarComponent } from '../navbar/navbar.component';
import { FooterComponent } from '../footer/footer.component';
import { VideoService } from '../services/video.service';
import { StorageService } from '../services/storage.service';
import { ProfileService } from '../services/profile.service';
import { NavigationService } from '../services/navigation.service';
import { ErrorService } from '../services/error.service';

@Component({
  selector: 'app-mainpage',
  imports: [AsyncPipe, LoadingScreenComponent, NavbarComponent, FooterComponent, DashboardComponent, FilmsComponent, SeriesComponent, WatchlistComponent],
  templateUrl: './mainpage.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './mainpage.component.scss'
})
export class MainpageComponent implements OnInit {
  currentPage: MainPage = 'dashboard';
  closeMenu: boolean = false;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly storage = inject(StorageService);
  private readonly profileService = inject(ProfileService);
  private readonly nav = inject(NavigationService);
  private readonly error = inject(ErrorService);
  readonly videoService = inject(VideoService);

  /** Restores last section and (after a reload) the selected profile, loads videos. */
  ngOnInit() {
    const stored = this.storage.getString('currentPage', 'dashboard');
    this.currentPage = MAIN_PAGES.some((page) => page.key === stored) ? stored as MainPage : 'dashboard';

    if (this.profileService.profileSelected) {
      this.videoService.fetchVideoData();
      return;
    }
    this.profileService.restoreProfile().subscribe({
      next: (restored) => restored ? this.videoService.fetchVideoData() : this.nav.profiles(),
      error: (err) => {
        this.error.handleError(err);
        this.nav.profiles();
      }
    });
  }

  /** Section switched in navbar. */
  onPageChanged(page: MainPage) {
    this.videoService.setVideoLoading(true);
    this.currentPage = page;
  }

  /** True if section is active. */
  activePage(page: MainPage): boolean {
    return this.currentPage === page;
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
