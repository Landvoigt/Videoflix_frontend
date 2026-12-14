import { ChangeDetectorRef, Component, ChangeDetectionStrategy, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { DialogCreateProfileComponent } from '../dialog-create-profile/dialog-create-profile.component';
import { NavigationService } from '../services/navigation.service';
import { AlertService } from '../services/alert.service';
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

  private subscriptions = new Subscription();

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly profileService = inject(ProfileService);
  private readonly alert = inject(AlertService);
  readonly navService = inject(NavigationService);
  readonly videoService = inject(VideoService);

  /** Listens to profiles + current profile, loads them. */
  ngOnInit(): void {
    this.subscriptions.add(
      this.profileService.profiles$.subscribe((profiles: Models.Profile[]) => {
        this.profiles = profiles;
        this.cdr.detectChanges();
      })
    );
    this.subscriptions.add(
      this.profileService.currentProfile$.subscribe((profile: Models.Profile | null) => {
        this.currentProfileId = profile?.id ?? null;
        this.cdr.detectChanges();
      })
    );
    this.profileService.loadProfilesAndSetCurrent(this.currentProfileId);
  }

  /** Shows edit button of hovered tile. */
  toggleEditBtn(index: number | null) {
    this.hoveredIndex = index;
  }

  /** Opens dialog in create mode. */
  openCreateProfile() {
    this.isEdit = false;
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
    this.profileService.loadProfilesAndSetCurrent(this.currentProfileId);
    this.isEdit = false;
    this.isDialogOpen = false;
  }

  /** Activates profile, loads videos, opens main page. */
  startApp(profileId: number) {
    this.videoService.setAppLoading(true);
    this.profileService.updateProfile(profileId, { active: true })
      .subscribe((profile: Models.Profile) => {
        if (profile) {
          this.profileService.setProfile(profile);
          this.profileService.profileSelected = true;
          this.videoService.fetchVideoData(true);
          this.navService.main();
        } else {
          this.videoService.setAppLoading(false);
          this.alert.showError('Profile could not be loaded');
        }
      });
  }

  /** Avatar path for id. */
  getProfileImage(avatarId: number): string {
    return this.profileImages[avatarId];
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }
}
