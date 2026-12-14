import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { map } from 'rxjs/operators';
import { NavigationService } from './navigation.service';
import { StorageService } from './storage.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly TOKEN_KEY: string = 'authToken';

  private readonly storage = inject(StorageService);
  private readonly nav = inject(NavigationService);

  /** True if an auth token is stored. */
  isLoggedIn(): Observable<boolean> {
    return of(!!this.storage.getString(this.TOKEN_KEY));
  }

  /** Guard: allows logged-in users, otherwise redirects to login. */
  canActivate(): Observable<boolean> {
    return this.isLoggedIn().pipe(
      map(isLoggedIn => {
        if (!isLoggedIn) this.nav.login();
        return isLoggedIn;
      })
    );
  }

  /** Guard: redirects logged-in users to profile selection. */
  redirectIfLoggedIn(): Observable<boolean> {
    return this.isLoggedIn().pipe(
      map(isLoggedIn => {
        if (isLoggedIn) this.nav.profiles();
        return !isLoggedIn;
      })
    );
  }

  /** Stores token, opens profile selection. */
  login(token: string): void {
    this.storage.set(this.TOKEN_KEY, token);
    this.nav.profiles();
  }

  /** Removes token, opens landing page. */
  logout(): void {
    this.storage.remove(this.TOKEN_KEY);
    this.nav.welcome();
  }

  /** `Authorization` header value or null. */
  getAuthenticationToken(): string | null {
    const token = this.storage.getString(this.TOKEN_KEY);
    return token ? `Token ${token}` : null;
  }
}
