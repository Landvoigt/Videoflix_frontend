import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, map, tap } from 'rxjs';
import { RestService } from './rest.service';
import { StorageService } from './storage.service';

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

  private readonly rest = inject(RestService);
  private readonly storage = inject(StorageService);

  /** True once a profile is chosen. */
  get profileSelected(): boolean {
    return this.currentProfileSubject.value !== null;
  }

  /** Id of the profile chosen last (survives reloads). */
  get storedProfileId(): number | null {
    return this.storage.getNumber(this.PROFILE_ID_KEY, 0) || null;
  }

  /** Loads profiles of the account. */
  loadProfiles(): Observable<Models.Profile[]> {
    return this.rest.getProfiles().pipe(
      tap((profiles) => {
        this.profilesSubject.next(profiles);
        const current = this.currentProfileSubject.value;
        const fresh = current ? profiles.find((p) => p.id === current.id) : undefined;
        if (fresh) this.currentProfileSubject.next(fresh);
      })
    );
  }

  /** After a reload: re-selects the stored profile. Emits false if there is none (anymore). */
  restoreProfile(): Observable<boolean> {
    const profileId = this.storedProfileId;
    return this.loadProfiles().pipe(
      map((profiles) => {
        const profile = profiles.find((p) => p.id === profileId) ?? null;
        if (profile) {
          this.setProfile(profile);
        } else {
          this.clearProfile();
        }
        return profile !== null;
      })
    );
  }

  /** Selects profile, remembers its id. */
  setProfile(profile: Models.Profile): void {
    if (profile.id) this.storage.set(this.PROFILE_ID_KEY, profile.id);
    if (this.currentProfileSubject.value?.id !== profile.id) {
      this.currentProfileSubject.next(profile);
    }
  }

  /** Forgets the selected profile. */
  clearProfile(): void {
    this.storage.remove(this.PROFILE_ID_KEY);
    if (this.currentProfileSubject.value !== null) {
      this.currentProfileSubject.next(null);
    }
  }

  /** Drops the selection if that profile was deleted. */
  onProfileDeleted(id: number): void {
    if (this.currentProfileSubject.value?.id === id || this.storedProfileId === id) {
      this.clearProfile();
    }
  }
}
