import { Component, ChangeDetectionStrategy, OnInit, inject } from '@angular/core';
import { VideoComponent } from '../../video/video.component';
import { VideoService } from '../../services/video.service';
import { ProfileService } from '../../services/profile.service';

import * as Interfaces from '../../interfaces';

@Component({
  selector: 'app-playlist',
  imports: [VideoComponent],
  templateUrl: './playlist.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './playlist.component.scss'
})
export class PlaylistComponent implements OnInit {
  videoData: Interfaces.VideoData[] = [];
  viewList: string[] = [];
  loading: boolean = true;

  private readonly videoService = inject(VideoService);
  private readonly profileService = inject(ProfileService);

  /** Reads liked videos of current profile from cache (fetches if empty). */
  ngOnInit(): void {
    this.viewList = this.profileService.currentProfileSubject.value?.liked_list ?? [];
    this.videoData = this.videoService.getVideoDataByUrls(this.viewList);
    if (this.videoData.length === 0) this.videoService.fetchVideoData(true);
    this.loading = false;
  }
}
