import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Location } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class NavigationService {
  private readonly router = inject(Router);
  private readonly locate = inject(Location);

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

  /** Opens registration. */
  register() {
    this.router.navigate(['/register']);
  }

  /** Opens registration confirmation. */
  registerSuccess() {
    this.router.navigate(['/register_success']);
  }

  /** Opens password reset request. */
  sendMail() {
    this.router.navigate(['/send_mail']);
  }

  /** Opens the player for a film or episode. */
  watch(videoKey: string) {
    this.router.navigate(['/watch', videoKey]);
  }

  /** Opens the detail page of a series. */
  series(seriesKey: string) {
    this.router.navigate(['/series', seriesKey]);
  }

  /** Opens account settings. */
  account() {
    this.router.navigate(['/account']);
  }

  /** Opens profile selection. */
  profiles() {
    this.router.navigate(['/selection']);
  }

  /** Opens main page. */
  main() {
    this.router.navigate(['/mainpage']);
  }

  /** Opens imprint. */
  imprint() {
    this.router.navigate(['/imprint']);
  }

  /** Opens contact form. */
  contact() {
    this.router.navigate(['/contact']);
  }

  /** Opens privacy policy. */
  policy() {
    this.router.navigate(['/policy']);
  }

  /** Opens error page with params. */
  error(params: any) {
    this.router.navigate(['/error'], params);
  }

}
