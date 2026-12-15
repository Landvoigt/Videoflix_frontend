import { ChangeDetectorRef, Component, ChangeDetectionStrategy, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { NavigationService } from '../services/navigation.service';
import { ProfileService } from '../services/profile.service';
import { AuthService } from '../services/auth.service';
import { StorageService } from '../services/storage.service';

import * as Models from '../models';

export type MainPage = 'dashboard' | 'films' | 'series' | 'watchlist';

/** Sections of the main page, in navbar order. */
export const MAIN_PAGES: { key: MainPage; label: string }[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'films', label: 'Films' },
  { key: 'series', label: 'Series' },
  { key: 'watchlist', label: 'Watchlist' },
];

@Component({
  selector: 'navbar',
  imports: [CommonModule],
  templateUrl: './navbar.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './navbar.component.scss'
})
export class NavbarComponent implements OnInit, OnChanges, OnDestroy {
  @Input() closeMenu: boolean = false;
  @Input() currentPage: MainPage | null = null;
  @Output() pageChanged = new EventEmitter<MainPage>();

  readonly pages = MAIN_PAGES;
  readonly DEFAULT_AVATAR: string = '/assets/svg/default_avatar.svg';

  userMenuOpen: boolean = false;
  mobileMenuOpen: boolean = false;

  currentProfile: Models.Profile | null = null;
  private profileSub?: Subscription;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly storage = inject(StorageService);
  readonly authService = inject(AuthService);
  readonly navService = inject(NavigationService);
  readonly profileService = inject(ProfileService);

  /** Tracks current profile. */
  ngOnInit(): void {
    this.profileSub = this.profileService.currentProfile$.subscribe((profile: Models.Profile | null) => {
      this.currentProfile = profile;
      this.cdr.detectChanges();
    });
  }

  /** Parent pulses `closeMenu` to close all menus. */
  ngOnChanges() {
    if (this.closeMenu) {
      this.closeUserMenu();
      this.closeMobileMenu();
    }
  }

  toggleUserMenu() {
    this.userMenuOpen = !this.userMenuOpen;
  }

  closeUserMenu() {
    this.userMenuOpen = false;
  }

  toggleMobileMenu() {
    this.mobileMenuOpen = !this.mobileMenuOpen;
  }

  closeMobileMenu() {
    this.mobileMenuOpen = false;
  }

  /** Switches main page section, remembers it. */
  changePage(page: MainPage) {
    this.closeUserMenu();
    this.closeMobileMenu();
    this.navService.main();
    this.currentPage = page;
    this.pageChanged.emit(page);
    this.storage.set('currentPage', page);
  }

  /** True if section is active. */
  activePage(page: MainPage): boolean {
    return this.currentPage === page;
  }

  goToProfiles() {
    this.navService.profiles();
  }

  goToAccount() {
    this.closeUserMenu();
    this.navService.account();
  }

  /** Avatar of current profile or default. */
  getProfileImage(): string {
    const avatarId = this.currentProfile?.avatar_id;
    return (avatarId != null && Models.ProfileImages[avatarId]) || this.DEFAULT_AVATAR;
  }

  ngOnDestroy(): void {
    this.profileSub?.unsubscribe();
  }
}
