import { Component, ChangeDetectionStrategy, ElementRef, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ProfileService } from '../services/profile.service';
import { AuthService } from '../services/auth.service';

import * as Models from '../models';

@Component({
  selector: 'navbar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './navbar.component.scss'
})
export class NavbarComponent implements OnInit {
  readonly sections = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/films', label: 'Films' },
    { path: '/series', label: 'Series' },
    { path: '/watchlist', label: 'Watchlist' },
  ];
  readonly DEFAULT_AVATAR: string = '/assets/svg/default_avatar.svg';

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly profileService = inject(ProfileService);
  readonly authService = inject(AuthService);

  /** False until the session was checked; until then neither app menu nor login links are shown. */
  readonly sessionKnown = signal(false);
  readonly loggedIn = computed(() => !!this.authService.accessToken());
  readonly profile = toSignal(this.profileService.currentProfile$, { initialValue: null });

  /** Avatar of current profile or default. */
  readonly avatar = computed(() => {
    const avatarId = this.profile()?.avatar_id;
    return (avatarId != null && Models.ProfileImages[avatarId]) || this.DEFAULT_AVATAR;
  });

  readonly userMenuOpen = signal(false);
  readonly mobileMenuOpen = signal(false);

  /** On public pages and after a reload: restores session and profile. */
  ngOnInit(): void {
    this.authService.ensureSession().subscribe((loggedIn) => {
      this.sessionKnown.set(true);
      if (loggedIn && !this.profileService.profileSelected && this.profileService.storedProfileId) {
        this.profileService.restoreProfile().subscribe({ error: () => { } });
      }
    });
  }

  toggleUserMenu() {
    this.userMenuOpen.update((open) => !open);
    this.mobileMenuOpen.set(false);
  }

  toggleMobileMenu() {
    this.mobileMenuOpen.update((open) => !open);
    this.userMenuOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  closeMenus() {
    this.userMenuOpen.set(false);
    this.mobileMenuOpen.set(false);
  }

  /** A click anywhere else closes the menus. */
  @HostListener('document:click', ['$event.target'])
  onDocumentClick(target: EventTarget | null) {
    if (target instanceof Node && !this.host.nativeElement.contains(target)) this.closeMenus();
  }
}
