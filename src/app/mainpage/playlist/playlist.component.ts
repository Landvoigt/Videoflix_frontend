import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { VideoComponent } from '../../video/video.component';
import { VideoService } from '../../services/video.service';

@Component({
  selector: 'app-playlist',
  imports: [VideoComponent],
  templateUrl: './playlist.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './playlist.component.scss'
})
export class PlaylistComponent {
  readonly loading: boolean = false;

  /** Watchlist of the selected profile (updates live when toggled). */
  readonly videoService = inject(VideoService);

  get videoData() {
    return this.videoService.watchlist();
  }
}
