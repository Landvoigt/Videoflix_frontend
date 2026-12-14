import { Component, ChangeDetectionStrategy, OnInit, inject } from '@angular/core';
import { VideoComponent } from '../../video/video.component';
import { VideoService } from '../../services/video.service';

import * as Interfaces from '../../interfaces';

@Component({
  selector: 'app-series',
  imports: [VideoComponent],
  templateUrl: './series.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './series.component.scss'
})
export class SeriesComponent implements OnInit {
  videoData: Interfaces.VideoData[] = [];
  category: string = 'film';
  loading: boolean = true;

  private readonly videoService = inject(VideoService);

  /** Reads videos of category from cache (fetches if empty). */
  ngOnInit(): void {
    this.videoData = this.videoService.getVideoDataByCategory(this.category);
    if (this.videoData.length === 0) this.videoService.fetchVideoData(true);
    this.loading = false;
  }
}
