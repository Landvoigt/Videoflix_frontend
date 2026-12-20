import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { VideoComponent } from '../../video/video.component';
import { EmptyStateComponent } from '../../empty-state/empty-state.component';
import { VideoService } from '../../services/video.service';

/** Watchlist of the selected profile (updates live when toggled). */
@Component({
  selector: 'app-watchlist',
  imports: [VideoComponent, EmptyStateComponent],
  templateUrl: './watchlist.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './watchlist.component.scss'
})
export class WatchlistComponent {
  readonly videoService = inject(VideoService);
}
