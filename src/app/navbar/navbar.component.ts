import { Component, ChangeDetectionStrategy, ElementRef, HostListener, OnInit, computed, effect, inject, signal, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ProfileService } from '../services/profile.service';
import { SearchService } from '../services/search.service';
import { AuthService } from '../services/auth.service';

import * as Models from '../models';

/** Floating bar at the top; pages start behind it, so they leave space or show a big picture there. */
@Component({
  selector: 'navbar',
  imports: [NgTemplateOutlet, RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
  changeDetection: ChangeDetectionStrategy.Eager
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
  readonly search = inject(SearchService);

  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  /** False until the session was checked; until then neither app menu nor login links are shown. */
  readonly sessionKnown = signal(false);
  readonly loggedIn = computed(() => !!this.authService.accessToken());
  readonly profile = toSignal(this.profileService.currentProfile$, { initialValue: null });

  /** Avatar of current profile or default. */
  readonly avatar = computed(() => {
    const avatarId = this.profile()?.avatar_id;
    return (avatarId != null && Models.ProfileImages[avatarId]) || this.DEFAULT_AVATAR;
  });

  readonly menuOpen = signal(false);
  /** Scrolled down: the bar takes less space. */
  readonly scrolled = signal(false);

  constructor() {
    // ready to type as soon as the search opens
    effect(() => this.searchInput()?.nativeElement.focus());
  }

  /** On public pages and after a reload: restores session and profile. */
  ngOnInit(): void {
    this.authService.ensureSession().subscribe((loggedIn) => {
      this.sessionKnown.set(true);
      if (loggedIn && !this.profileService.profileSelected && this.profileService.storedProfileId) {
        this.profileService.restoreProfile().subscribe({ error: () => { } });
      }
    });
  }

  toggleMenu() {
    this.menuOpen.update((open) => !open);
  }

  openSearch() {
    this.closeMenu();
    this.search.open();
  }

  /** Escape closes the menu, then ends the search. */
  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.menuOpen()) this.closeMenu();
    else if (this.search.active()) this.search.cancel();
  }

  closeMenu() {
    this.menuOpen.set(false);
  }

  /** A click anywhere else closes the menu. */
  @HostListener('document:click', ['$event.target'])
  onDocumentClick(target: EventTarget | null) {
    if (target instanceof Node && !this.host.nativeElement.contains(target)) this.closeMenu();
  }

  @HostListener('window:scroll')
  onScroll() {
    this.scrolled.set(window.scrollY > 80);
  }
}
