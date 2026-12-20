import { ChangeDetectorRef, Component, ChangeDetectionStrategy, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { DialogCreateProfileComponent } from '../dialog-create-profile/dialog-create-profile.component';
import { NavigationService } from '../services/navigation.service';
import { ErrorService } from '../services/error.service';
import { ProfileService } from '../services/profile.service';
import { VideoService } from '../services/video.service';
import { BackgroundGlowComponent } from '../background-glow/background-glow.component';

import * as Models from '../models';

@Component({
  selector: 'app-profiles',
  imports: [RouterLink, DialogCreateProfileComponent, BackgroundGlowComponent],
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

  state: 'loading' | 'ready' | 'failed' = 'loading';

  /** Element that opened the dialog, gets the focus back. */
  private opener: Element | null = null;
  private profilesSub?: Subscription;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly profileService = inject(ProfileService);
  private readonly error = inject(ErrorService);
  private readonly navService = inject(NavigationService);
  private readonly videoService = inject(VideoService);

  get title(): string {
    if (!this.profiles.length) return 'Create up to 3 profiles';
    return this.profiles.length < 3 ? 'Select a profile or create a new one' : 'Select a profile';
  }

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
    this.profileService.loadProfiles().subscribe({
      next: () => this.setState('ready'),
      error: (err) => {
        if (this.state !== 'ready') this.setState('failed');
        this.error.handleError(err);
      }
    });
  }

  private setState(state: 'ready' | 'failed'): void {
    this.state = state;
    this.cdr.detectChanges();
  }

  /** Opens dialog in create mode. */
  openCreateProfile() {
    this.opener = document.activeElement;
    this.isEdit = false;
    this.currentProfileId = null;
    this.isDialogOpen = true;
  }

  /** Opens dialog in edit mode. */
  openEditProfile(event: MouseEvent, profileId: number): void {
    event.stopPropagation();
    this.opener = document.activeElement;
    this.currentProfileId = profileId;
    this.isEdit = true;
    this.isDialogOpen = true;
  }

  /** Closes dialog, reloads profiles. */
  closeDialog() {
    this.loadProfiles();
    this.isEdit = false;
    this.isDialogOpen = false;
    setTimeout(() => (this.opener as HTMLElement | null)?.focus()); // once the page is no longer inert
  }

  /** Selects profile, loads films, opens the dashboard. */
  startApp(profile: Models.Profile) {
    this.profileService.setProfile(profile);
    this.videoService.setAppLoading(true);
    this.videoService.fetchFilms(true);
    this.navService.dashboard();
  }

  /** Avatar path for id. */
  getProfileImage(avatarId: number): string {
    return this.profileImages[avatarId];
  }

  ngOnDestroy(): void {
    this.profilesSub?.unsubscribe();
  }
}
