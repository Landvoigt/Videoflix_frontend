import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError, timeout } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../services/auth.service';
import { SessionExpiredError } from '../utils/errors';

const API = environment.API_BASE_URL;
const AUTH_ENDPOINTS = `${API}/auth/`;
/** Gives up on a server that accepts the request but never answers (ms). */
const REQUEST_TIMEOUT = 30000;

/** Adds `Authorization: Bearer <access>` if logged in. */
function withToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}

function isUnauthorized(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status === 401;
}

/**
 * API requests: always with credentials (the refresh cookie is path-scoped to /api/auth/, but
 * cookie-setting responses like a password change must be accepted), plus the access token.
 * On 401 the access token is refreshed once and the request retried. If the session is gone, callers
 * get a `SessionExpiredError` (the user is already informed); if the refresh itself could not reach
 * the server, they get that error and the user stays logged in.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(API)) return next(req);
  const send = (request: HttpRequest<unknown>) => next(request).pipe(timeout(REQUEST_TIMEOUT));

  req = req.clone({ withCredentials: true });
  if (req.url.startsWith(AUTH_ENDPOINTS)) return send(req);

  const auth = inject(AuthService);
  const token = auth.accessToken();
  const expire = () => {
    auth.sessionExpired();
    return throwError(() => new SessionExpiredError());
  };

  return send(withToken(req, token)).pipe(
    catchError((error: unknown) => {
      if (!token || !isUnauthorized(error)) return throwError(() => error);

      return auth.refresh().pipe(
        switchMap((fresh) => {
          if (!fresh) return expire();
          return send(withToken(req, fresh)).pipe(
            catchError((retryError: unknown) => isUnauthorized(retryError) ? expire() : throwError(() => retryError))
          );
        })
      );
    })
  );
};
