import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, defer, finalize, firstValueFrom, map, of, retry, shareReplay, tap, throwError, timer } from 'rxjs';
import { NavigationService } from './navigation.service';
import { ProfileService } from './profile.service';
import { RestService } from './rest.service';
import { AlertService } from './alert.service';
import { VideoService } from './video.service';
import { ErrorService } from './error.service';

import * as Interfaces from '../interfaces';

/**
 * Session handling: the short-lived access token lives only in memory,
 * the refresh token is an httpOnly cookie the backend sets on login.
 */
@Injectable({
  providedIn: 'root'
})
export class AuthService {
  /** Name of the lock that lets only one browser tab refresh at a time. */
  private readonly REFRESH_LOCK: string = 'videoflix-refresh';

  readonly accessToken = signal<string | null>(null);
  readonly user = signal<Interfaces.User | null>(null);

  /** True once the server told us whether a session exists (avoids refreshing on every navigation). */
  private sessionChecked: boolean = false;
  private refreshInFlight$: Observable<string | null> | null = null;

  private readonly rest = inject(RestService);
  private readonly nav = inject(NavigationService);
  private readonly alert = inject(AlertService);
  private readonly profileService = inject(ProfileService);
  private readonly videoService = inject(VideoService);
  private readonly error = inject(ErrorService);

  /** Logs in with email or username, starts session. */
  login(login: string, password: string): Observable<Interfaces.Session> {
    return this.rest.login(login, password).pipe(tap((session) => this.startSession(session)));
  }

  /** Changes password; the backend ends all other sessions and returns a fresh one. */
  changePassword(currentPassword: string, password: string): Observable<Interfaces.Session> {
    return this.rest.changePassword(currentPassword, password).pipe(tap((session) => this.startSession(session)));
  }

  /** Deletes the account, clears local state, opens landing page. */
  deleteAccount(password: string): Observable<void> {
    return this.rest.deleteAccount(password).pipe(
      tap(() => {
        this.clearSession();
        this.nav.welcome();
      })
    );
  }

  /**
   * New access token from the refresh cookie. Emits null only if the server says the session is gone;
   * errors if the server can't be reached (after two retries), then the session is kept.
   * Parallel calls share one request.
   */
  refresh(): Observable<string | null> {
    this.refreshInFlight$ ??= defer(() => this.requestRefresh()).pipe(
      retry({ count: 2, delay: (error, attempt) => this.isSessionGone(error) ? throwError(() => error) : timer(attempt * 700) }),
      map((response): string | null => response.access),
      catchError((error) => this.isSessionGone(error) ? of(null) : throwError(() => error)),
      tap((token) => this.keepToken(token)),
      finalize(() => this.refreshInFlight$ = null),
      shareReplay(1)
    );
    return this.refreshInFlight$;
  }

  /** Remembers the new token; null = the session is over. */
  private keepToken(token: string | null): void {
    if (token) {
      this.accessToken.set(token);
    } else {
      this.clearSession();
    }
    this.sessionChecked = true;
  }

  /** True if logged in; restores the session from the refresh cookie after a reload. */
  ensureSession(): Observable<boolean> {
    if (this.accessToken()) return of(true);
    if (this.sessionChecked) return of(false);
    return this.refresh().pipe(
      map((token) => !!token),
      catchError(() => of(false)) // server not reachable: unknown, asked again next time
    );
  }

  /** Guard: allows logged-in users, otherwise redirects to login. */
  canActivate(): Observable<boolean> {
    return this.ensureSession().pipe(
      tap((loggedIn) => {
        if (loggedIn) return;
        if (!this.sessionChecked) this.alert.showError(this.error.NO_RESPONSE);
        this.nav.login();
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

  /**
   * The refresh token changes with every use, and a used one ends the session. Tabs share the cookie,
   * so they take turns: the next tab sends its request only after the previous one got the new cookie.
   */
  private requestRefresh(): Promise<{ access: string }> {
    const request = () => firstValueFrom(this.rest.refresh());
    return navigator.locks ? navigator.locks.request(this.REFRESH_LOCK, request) : request();
  }

  /** The server rejected the refresh token (in contrast to network or server trouble). */
  private isSessionGone(error: unknown): boolean {
    return error instanceof HttpErrorResponse && error.status === 401;
  }

  /** Keeps the access token and user of a new session. */
  private startSession(session: Interfaces.Session): void {
    this.accessToken.set(session.access);
    this.user.set(session.user);
    this.sessionChecked = true;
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
