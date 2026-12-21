import { Component, ChangeDetectionStrategy, OnInit, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { LoadingScreenComponent } from '../loading-screen/loading-screen.component';
import { NavbarComponent } from '../navbar/navbar.component';
import { FooterComponent } from '../footer/footer.component';
import { MazeBackgroundComponent } from '../maze-background/maze-background.component';
import { VideoService } from '../services/video.service';
import { ProfileService } from '../services/profile.service';
import { NavigationService } from '../services/navigation.service';
import { ErrorService } from '../services/error.service';

/** Frame of the sections (dashboard, films, series, watchlist, search): navbar, loading screen, footer. */
@Component({
  selector: 'app-mainpage',
  imports: [AsyncPipe, RouterOutlet, LoadingScreenComponent, NavbarComponent, FooterComponent, MazeBackgroundComponent],
  templateUrl: './mainpage.component.html',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class MainpageComponent implements OnInit {
  private readonly profileService = inject(ProfileService);
  private readonly nav = inject(NavigationService);
  private readonly error = inject(ErrorService);
  readonly videoService = inject(VideoService);

  /** Restores the selected profile after a reload, loads the films. */
  ngOnInit() {
    if (this.profileService.profileSelected) {
      this.videoService.fetchFilms();
      return;
    }
    this.profileService.restoreProfile().subscribe({
      next: (restored) => restored ? this.videoService.fetchFilms() : this.nav.profiles(),
      error: (err) => {
        this.error.handleError(err);
        this.nav.profiles();
      }
    });
  }
}
