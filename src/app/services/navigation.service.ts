import { Injectable, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Location } from '@angular/common';
import { filter } from 'rxjs';

/** Navigation from code; templates use `routerLink`. */
@Injectable({
  providedIn: 'root'
})
export class NavigationService {
  private readonly router = inject(Router);
  private readonly locate = inject(Location);

  /** Last page besides player and search; both lead back there. */
  private lastPage: string | null = null;
  /** The player was opened on that page: the browser's "back" returns to it, where it was scrolled to. */
  private lastPageIsPrevious: boolean = false;

  constructor() {
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe((event) => {
      if (!/^\/(watch|search)\b/.test(event.urlAfterRedirects)) this.lastPage = event.urlAfterRedirects;
    });
  }

  /** Browser back. */
  back() {
    this.locate.back();
  }

  /** Opens landing page. */
  welcome() {
    this.router.navigate(['/welcome']);
  }

  /** Opens login. */
  login() {
    this.router.navigate(['/login']);
  }

  /** Opens registration confirmation; the email is needed to send the link again. */
  registerSuccess(email: string) {
    this.router.navigate(['/register_success'], { state: { email } });
  }

  /** Opens password reset request. */
  sendMail() {
    this.router.navigate(['/send_mail']);
  }

  /** Opens the form for a new verification email. */
  resendVerification(email: string) {
    this.router.navigate(['/resend_verification'], { state: { email } });
  }

  /** Email handed over by the previous page, to prefill a form (not part of the address). */
  get passedEmail(): string {
    return (this.locate.getState() as { email?: string } | null)?.email ?? '';
  }

  /** Opens profile selection. */
  profiles() {
    this.router.navigate(['/selection']);
  }

  /** Opens dashboard. */
  dashboard() {
    this.router.navigate(['/dashboard']);
  }

  /** Opens the overview of all series. */
  seriesOverview() {
    this.router.navigate(['/series']);
  }

  /** Opens the detail page of a series. */
  series(seriesKey: string) {
    this.router.navigate(['/series', seriesKey]);
  }

  /** Opens the player for a film or episode. */
  watch(videoKey: string) {
    this.lastPageIsPrevious = this.router.url === this.lastPage;
    this.router.navigate(['/watch', videoKey]);
  }

  /** Switches the player to the next episode (browser back skips the previous one). */
  watchNext(videoKey: string) {
    this.router.navigate(['/watch', videoKey], { replaceUrl: true });
  }

  /** Ends the search where it was started; opened by link: on the dashboard. */
  leaveSearch() {
    this.router.navigateByUrl(this.lastPage ?? '/dashboard');
  }

  /** Leaves the player to where it was opened; opened by link: to the series or the dashboard. */
  leavePlayer(seriesKey: string | null | undefined) {
    if (this.lastPageIsPrevious) {
      this.lastPageIsPrevious = false;
      this.locate.back();
    } else if (this.lastPage) {
      this.router.navigateByUrl(this.lastPage);
    } else if (seriesKey) {
      this.series(seriesKey);
    } else {
      this.dashboard();
    }
  }
}
