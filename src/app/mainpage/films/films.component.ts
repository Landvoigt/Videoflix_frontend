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
