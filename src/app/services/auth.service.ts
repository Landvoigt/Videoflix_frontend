import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, map, of, shareReplay, tap } from 'rxjs';
import { NavigationService } from './navigation.service';
import { ProfileService } from './profile.service';
import { RestService } from './rest.service';
import { AlertService } from './alert.service';
import { VideoService } from './video.service';

import * as Interfaces from '../interfaces';

/**
 * Session handling: the short-lived access token lives only in memory,
 * the refresh token is an httpOnly cookie the backend sets on login.
 */
@Injectable({
  providedIn: 'root'
})
export class AuthService {
  readonly accessToken = signal<string | null>(null);
  readonly user = signal<Interfaces.User | null>(null);

  /** True once we know whether a session exists (avoids refreshing on every navigation). */
  private sessionChecked: boolean = false;
  private refreshInFlight$: Observable<string | null> | null = null;

  private readonly rest = inject(RestService);
  private readonly nav = inject(NavigationService);
  private readonly alert = inject(AlertService);
  private readonly profileService = inject(ProfileService);
  private readonly videoService = inject(VideoService);

  /** Logs in with email or username, starts session. */
  login(login: string, password: string): Observable<Interfaces.Session> {
    return this.rest.login(login, password).pipe(
      tap((session) => {
        this.accessToken.set(session.access);
        this.user.set(session.user);
        this.sessionChecked = true;
      })
    );
  }

  /** New access token from refresh cookie (null if session is gone). Parallel calls share one request. */
  refresh(): Observable<string | null> {
    if (!this.refreshInFlight$) {
      this.refreshInFlight$ = this.rest.refresh().pipe(
        map((response) => response.access),
        tap((token) => this.accessToken.set(token)),
        catchError(() => {
          this.clearSession();
          return of(null);
        }),
        tap(() => this.sessionChecked = true),
        finalize(() => this.refreshInFlight$ = null),
        shareReplay(1)
      );
    }
    return this.refreshInFlight$;
  }

  /** True if logged in; restores the session from the refresh cookie after a reload. */
  ensureSession(): Observable<boolean> {
    if (this.accessToken()) return of(true);
    if (this.sessionChecked) return of(false);
    return this.refresh().pipe(map((token) => !!token));
  }

  /** Guard: allows logged-in users, otherwise redirects to login. */
  canActivate(): Observable<boolean> {
    return this.ensureSession().pipe(
      tap((loggedIn) => {
        if (!loggedIn) this.nav.login();
      })
    );
  }

  /** Guard: redirects logged-in users to profile selection. */
  redirectIfLoggedIn(): Observable<boolean> {
    return this.ensureSession().pipe(
      map((loggedIn) => {
        if (loggedIn) this.nav.profiles();
        return !loggedIn;
      })
    );
  }

  /** Ends session on the server, clears local state, opens landing page. */
  logout(): void {
    this.rest.logout().subscribe({ error: () => { } });
    this.clearSession();
    this.nav.welcome();
  }

  /** Called when the refresh token is gone: back to login. */
  sessionExpired(): void {
    this.clearSession();
    this.alert.showError('Your session has expired. Please log in again.');
    this.nav.login();
  }

  /** Forgets token, user and selected profile. */
  private clearSession(): void {
    this.accessToken.set(null);
    this.user.set(null);
    this.sessionChecked = true;
    this.profileService.clearProfile();
    this.videoService.clear();
  }
}
