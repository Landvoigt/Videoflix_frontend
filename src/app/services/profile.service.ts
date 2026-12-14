import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, switchMap, tap } from 'rxjs';
import { RestService } from './rest.service';
import { StorageService } from './storage.service';
import { AuthService } from './auth.service';

import * as Models from '../models';

@Injectable({
  providedIn: 'root'
})
export class ProfileService {
  private readonly PROFILE_ID_KEY: string = 'currentProfileId';

  readonly profilesSubject = new BehaviorSubject<Models.Profile[]>([]);
  readonly profiles$: Observable<Models.Profile[]> = this.profilesSubject.asObservable();

  readonly currentProfileSubject = new BehaviorSubject<Models.Profile | null>(null);
  readonly currentProfile$: Observable<Models.Profile | null> = this.currentProfileSubject.asObservable();

  profileSelected: boolean = false;

  private readonly rest = inject(RestService);
  private readonly storage = inject(StorageService);
  private readonly auth = inject(AuthService);

  constructor() {
    const profileId = this.storage.getNumber(this.PROFILE_ID_KEY, 0);
    if (profileId && this.auth.getAuthenticationToken()) this.loadProfilesAndSetCurrent(profileId);
  }

  /** Loads profiles, sets current by id. */
  loadProfilesAndSetCurrent(profileId: number | null): void {
    this.rest.getProfiles().subscribe({
      next: (profiles) => {
        this.profilesSubject.next(profiles);
        this.currentProfileSubject.next(profiles.find(profile => profile.id === profileId) ?? null);
      },
      error: (err) => console.warn('Profiles could not be loaded', err)
    });
  }

  /** Sets current profile, remembers its id. */
  setProfile(profile: Models.Profile): void {
    this.currentProfileSubject.next(profile);
    if (profile.id) this.storage.set(this.PROFILE_ID_KEY, profile.id);
  }

  /** PATCHes profile, reloads list, returns fresh profile. */
  updateProfile(id: number, payload: Partial<Models.Profile>): Observable<Models.Profile> {
    return this.rest.updateProfile(id, payload).pipe(
      switchMap(() => this.rest.getProfiles()),
      tap((profiles: Models.Profile[]) => {
        this.profilesSubject.next(profiles);
        this.currentProfileSubject.next(profiles.find(profile => profile.id === id) ?? null);
      }),
      switchMap(() => this.rest.getProfile(id))
    );
  }

  /** Creates profile, reloads list. */
  addProfile(profile: Models.Profile): void {
    this.rest.addProfile(profile).pipe(
      switchMap(() => this.rest.getProfiles()),
      tap((profiles: Models.Profile[]) => this.profilesSubject.next(profiles))
    ).subscribe();
  }

  /** Deletes profile, reloads list, clears current if deleted. */
  deleteProfile(id: number): void {
    this.rest.deleteProfile(id).pipe(
      switchMap(() => this.rest.getProfiles()),
      tap((profiles: Models.Profile[]) => {
        this.profilesSubject.next(profiles);
        if (this.currentProfileSubject.value?.id === id) {
          this.currentProfileSubject.next(null);
        }
      })
    ).subscribe();
  }

  /** Clears current profile. */
  clearProfile(): void {
    this.currentProfileSubject.next(null);
    this.storage.remove(this.PROFILE_ID_KEY);
  }
}
