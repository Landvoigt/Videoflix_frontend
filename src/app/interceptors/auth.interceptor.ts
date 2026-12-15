import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../services/auth.service';

const API = environment.API_BASE_URL;
const AUTH_ENDPOINTS = `${API}/auth/`;

/** Adds `Authorization: Bearer <access>` if logged in. */
function withToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}

/**
 * API requests: always with credentials (the refresh cookie is path-scoped to /api/auth/, but
 * cookie-setting responses like a password change must be accepted), plus the access token.
 * On 401 the access token is refreshed once and the request retried.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(API)) return next(req);
  req = req.clone({ withCredentials: true });
  if (req.url.startsWith(AUTH_ENDPOINTS)) return next(req);

  const auth = inject(AuthService);
  const hadToken = !!auth.accessToken();

  return next(withToken(req, auth.accessToken())).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401 || !hadToken) {
        return throwError(() => error);
      }
      return auth.refresh().pipe(
        switchMap((token) => {
          if (!token) {
            auth.sessionExpired();
            return throwError(() => error);
          }
          return next(withToken(req, token));
        })
      );
    })
  );
};
