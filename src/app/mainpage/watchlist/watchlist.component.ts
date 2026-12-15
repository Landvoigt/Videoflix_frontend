import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { VideoComponent } from '../../video/video.component';
import { VideoService } from '../../services/video.service';

@Component({
  selector: 'app-watchlist',
  imports: [VideoComponent],
  templateUrl: './watchlist.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './watchlist.component.scss'
})
export class WatchlistComponent {
  readonly loading: boolean = false;

  /** Watchlist of the selected profile (updates live when toggled). */
  readonly videoService = inject(VideoService);

  get videoData() {
    return this.videoService.watchlist();
  }
}
