import { HttpErrorResponse, HttpEvent, HttpHandlerFn, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, catchError, switchMap, throwError, timeout } from 'rxjs';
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

function send(req: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> {
  return next(req).pipe(timeout(REQUEST_TIMEOUT));
}

/** Tells the user that the session is gone; callers get a `SessionExpiredError`. */
function expire(auth: AuthService): Observable<never> {
  auth.sessionExpired();
  return throwError(() => new SessionExpiredError());
}

/** Gets a new access token and repeats the request with it. */
function refreshAndRepeat(req: HttpRequest<unknown>, next: HttpHandlerFn, auth: AuthService): Observable<HttpEvent<unknown>> {
  return auth.refresh().pipe(
    switchMap((token) => token ? send(withToken(req, token), next) : expire(auth)),
    catchError((error: unknown) => isUnauthorized(error) ? expire(auth) : throwError(() => error))
  );
}

/**
 * API requests: always with credentials (the refresh cookie is path-scoped to /api/auth/, but
 * cookie-setting responses like a password change must be accepted), plus the access token.
 * On 401 the access token is refreshed once and the request repeated. If the refresh could not reach
 * the server, callers get that error and the user stays logged in.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(API)) return next(req);

  req = req.clone({ withCredentials: true });
  if (req.url.startsWith(AUTH_ENDPOINTS)) return send(req, next);

  const auth = inject(AuthService);
  const token = auth.accessToken();
  return send(withToken(req, token), next).pipe(
    catchError((error: unknown) => token && isUnauthorized(error) ? refreshAndRepeat(req, next, auth) : throwError(() => error))
  );
};
