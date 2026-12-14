import { Injectable, inject, signal } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { AlertService } from './alert.service';
import { RestService } from './rest.service';
import { ProfileService } from './profile.service';

import * as Interfaces from '../interfaces';
import * as Models from '../models';

@Injectable({
  providedIn: 'root',
})
export class VideoService {
  private appLoadingSubject = new BehaviorSubject<boolean>(true);
  readonly appLoading$ = this.appLoadingSubject.asObservable();

  private videoLoadingSubject = new BehaviorSubject<boolean>(false);
  readonly videoLoading$ = this.videoLoadingSubject.asObservable();

  private videoData: Interfaces.VideoData[] = [];
  private thumbnailUrls: string[] = [];

  readonly updatingViewList = signal(false);
  videoDataLoaded: boolean = false;

  private readonly rest = inject(RestService);
  private readonly alert = inject(AlertService);
  private readonly profileService = inject(ProfileService);

  /** Loads video list once (or again if forced), ends app loading. */
  fetchVideoData(forceReload: boolean = false): void {
    if (this.videoData.length > 0 && !forceReload) return;

    this.rest.getVideoData().subscribe({
      next: (data: Interfaces.VideoData[]) => {
        this.videoData = data;
        this.thumbnailUrls = data.map(video => video.posterUrlGcs ?? '');
        setTimeout(() => {
          this.videoDataLoaded = true;
          this.setAppLoading(false);
        }, 1000);
      },
      error: (err) => console.warn('Video data could not be loaded', err)
    });
  }

  /** Adds/removes video from liked list of current profile. */
  toggleVideoInViewList(url: string) {
    const currentProfile = this.profileService.currentProfileSubject.value;
    if (!url || !currentProfile) return;

    const likedList = currentProfile.liked_list ?? [];
    currentProfile.liked_list = likedList.includes(url)
      ? likedList.filter(listUrl => listUrl !== url)
      : [...likedList, url];

    this.updateViewList(currentProfile);
  }

  /** PATCHes liked list of profile. */
  updateViewList(profile: Models.Profile) {
    if (!profile.id) return;
    this.updatingViewList.set(true);
    this.rest.updateProfile(profile.id, { liked_list: profile.liked_list }).subscribe({
      next: (updated: Models.Profile) => {
        if (!updated) this.alert.showError('View List could not be updated');
        this.updatingViewList.set(false);
      },
      error: () => {
        this.alert.showError('View List could not be updated');
        this.updatingViewList.set(false);
      }
    });
  }

  /** Fades audio of video element in or out. */
  fadeAudio(videoElement: HTMLVideoElement, fadeIn: boolean) {
    const fadeSteps = 50;
    const fadeInterval = (fadeIn ? 1000 : 50) / fadeSteps;
    const volumeStep = 1 / fadeSteps;

    if (fadeIn) {
      videoElement.muted = false;
      let currentVolume = 0;
      videoElement.volume = currentVolume;

      const fadeInInterval = setInterval(() => {
        if (currentVolume < 1) {
          currentVolume += volumeStep;
          videoElement.volume = Math.min(currentVolume, 1);
        } else {
          clearInterval(fadeInInterval);
        }
      }, fadeInterval);
    } else {
      let currentVolume = videoElement.volume;

      const fadeOutInterval = setInterval(() => {
        if (currentVolume > 0) {
          currentVolume -= volumeStep;
          videoElement.volume = Math.max(currentVolume, 0);
        } else {
          clearInterval(fadeOutInterval);
          videoElement.muted = true;
        }
      }, fadeInterval);
    }
  }

  setAppLoading(isLoading: boolean): void {
    this.appLoadingSubject.next(isLoading);
  }

  setVideoLoading(isLoading: boolean): void {
    this.videoLoadingSubject.next(isLoading);
  }

  getVideoData(): Interfaces.VideoData[] {
    return this.videoData;
  }

  getThumbnailUrls(): string[] {
    return this.thumbnailUrls;
  }

  getVideoDataByCategory(category: string): Interfaces.VideoData[] {
    return this.videoData.filter(video => video.category === category);
  }

  getVideoDataByUrls(urls: string[]): Interfaces.VideoData[] {
    if (!urls?.length) return [];
    return this.videoData.filter(video => urls.includes(video.hlsPlaylistUrl));
  }
}
