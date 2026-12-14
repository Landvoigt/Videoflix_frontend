import { ChangeDetectorRef, Component, ChangeDetectionStrategy, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { DialogCreateProfileComponent } from '../dialog-create-profile/dialog-create-profile.component';
import { NavigationService } from '../services/navigation.service';
import { ErrorService } from '../services/error.service';
import { ProfileService } from '../services/profile.service';
import { VideoService } from '../services/video.service';

import * as Models from '../models';

@Component({
  selector: 'app-profiles',
  imports: [CommonModule, DialogCreateProfileComponent],
  templateUrl: './profiles.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './profiles.component.scss'
})
export class ProfilesComponent implements OnInit, OnDestroy {
  profiles: Models.Profile[] = [];
  profileImages: string[] = Models.ProfileImages;

  isDialogOpen: boolean = false;
  isEdit: boolean = false;
  currentProfileId: number | null = null;

  loading: boolean = false;
  hoveredIndex: number | null = null;

  private profilesSub?: Subscription;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly profileService = inject(ProfileService);
  private readonly error = inject(ErrorService);
  readonly navService = inject(NavigationService);
  readonly videoService = inject(VideoService);

  /** Listens to profiles, loads them. */
  ngOnInit(): void {
    this.profilesSub = this.profileService.profiles$.subscribe((profiles: Models.Profile[]) => {
      this.profiles = profiles;
      this.cdr.detectChanges();
    });
    this.loadProfiles();
  }

  /** Fetches profiles of the account. */
  loadProfiles(): void {
    this.profileService.loadProfiles().subscribe({ error: (err) => this.error.handleError(err) });
  }

  /** Shows edit button of hovered tile. */
  toggleEditBtn(index: number | null) {
    this.hoveredIndex = index;
  }

  /** Opens dialog in create mode. */
  openCreateProfile() {
    this.isEdit = false;
    this.currentProfileId = null;
    this.isDialogOpen = true;
  }

  /** Opens dialog in edit mode. */
  openEditProfile(event: MouseEvent, profileId: number): void {
    event.stopPropagation();
    this.currentProfileId = profileId;
    this.isEdit = true;
    this.isDialogOpen = true;
  }

  /** Closes dialog, reloads profiles. */
  closeDialog() {
    this.loadProfiles();
    this.isEdit = false;
    this.isDialogOpen = false;
  }

  /** Selects profile, loads videos, opens main page. */
  startApp(profile: Models.Profile) {
    this.profileService.setProfile(profile);
    this.videoService.setAppLoading(true);
    this.videoService.fetchVideoData(true);
    this.navService.main();
  }

  /** Avatar path for id. */
  getProfileImage(avatarId: number): string {
    return this.profileImages[avatarId];
  }

  ngOnDestroy(): void {
    this.profilesSub?.unsubscribe();
  }
}
