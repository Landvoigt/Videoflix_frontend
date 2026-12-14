import { Component, ChangeDetectionStrategy, OnInit, inject } from '@angular/core';
import { VideoComponent } from '../../video/video.component';
import { VideoService } from '../../services/video.service';

import * as Interfaces from '../../interfaces';

@Component({
  selector: 'app-films',
  imports: [VideoComponent],
  templateUrl: './films.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './films.component.scss'
})
export class FilmsComponent implements OnInit {
  videoData: Interfaces.Video[] = [];
  loading: boolean = true;

  private readonly videoService = inject(VideoService);

  /** Reads films from cache (fetches if empty). */
  ngOnInit(): void {
    this.videoData = this.videoService.getVideoData();
    if (this.videoData.length === 0) this.videoService.fetchVideoData(true);
    this.loading = false;
  }
}
