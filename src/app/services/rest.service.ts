import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

import * as Interfaces from '../interfaces';
import * as Models from '../models';

/** Backend answer with a message for the user. */
export interface DetailResponse {
  detail: string;
}

@Injectable({
  providedIn: 'root'
})
export class RestService {
  private readonly apiBaseUrl: string = environment.API_BASE_URL;

  private readonly http = inject(HttpClient);

  // ---- auth (refresh token travels as httpOnly cookie, see auth interceptor) ----

  /** POST register; sends verification email. */
  register(email: string, username: string, password: string): Observable<DetailResponse> {
    return this.http.post<DetailResponse>(`${this.apiBaseUrl}/auth/register/`, { email, username, password });
  }

  /** POST confirm email address from the link in the verification email. */
  verifyEmail(uid: string, token: string): Observable<DetailResponse> {
    return this.http.post<DetailResponse>(`${this.apiBaseUrl}/auth/verify-email/`, { uid, token });
  }

  /** POST request a new verification email. */
  resendVerification(email: string): Observable<DetailResponse> {
    return this.http.post<DetailResponse>(`${this.apiBaseUrl}/auth/verify-email/resend/`, { email });
  }

  /** POST login with email or username; starts session. */
  login(login: string, password: string): Observable<Interfaces.Session> {
    return this.http.post<Interfaces.Session>(`${this.apiBaseUrl}/auth/login/`, { login, password });
  }

  /** POST new access token from refresh cookie. */
  refresh(): Observable<{ access: string }> {
    return this.http.post<{ access: string }>(`${this.apiBaseUrl}/auth/refresh/`, null);
  }

  /** POST end session (blacklists refresh token, deletes cookie). */
  logout(): Observable<void> {
    return this.http.post<void>(`${this.apiBaseUrl}/auth/logout/`, null);
  }

  /** POST request password reset email. */
  requestPasswordReset(email: string): Observable<DetailResponse> {
    return this.http.post<DetailResponse>(`${this.apiBaseUrl}/auth/password-reset/`, { email });
  }

  /** POST set new password from the link in the reset email. */
  confirmPasswordReset(uid: string, token: string, password: string): Observable<DetailResponse> {
    return this.http.post<DetailResponse>(`${this.apiBaseUrl}/auth/password-reset/confirm/`, { uid, token, password });
  }

  // ---- account ----

  /** GET logged-in account. */
  getAccount(): Observable<Interfaces.User> {
    return this.http.get<Interfaces.User>(`${this.apiBaseUrl}/user/account/`);
  }

  /** PATCH account (username, first/last name). */
  updateAccount(payload: Partial<Pick<Interfaces.User, 'username' | 'first_name' | 'last_name'>>): Observable<Interfaces.User> {
    return this.http.patch<Interfaces.User>(`${this.apiBaseUrl}/user/account/`, payload);
  }

  /** POST change password; ends all other sessions and starts a new one. */
  changePassword(current_password: string, password: string): Observable<Interfaces.Session> {
    return this.http.post<Interfaces.Session>(`${this.apiBaseUrl}/user/account/password/`, { current_password, password });
  }

  /** DELETE account (needs the password). */
  deleteAccount(password: string): Observable<void> {
    return this.http.delete<void>(`${this.apiBaseUrl}/user/account/`, { body: { password } });
  }

  // ---- profiles ----

  /** GET profiles of account. */
  getProfiles(): Observable<Models.Profile[]> {
    return this.http.get<Models.Profile[]>(`${this.apiBaseUrl}/profiles/`);
  }

  /** GET single profile. */
  getProfile(id: number): Observable<Models.Profile> {
    return this.http.get<Models.Profile>(`${this.apiBaseUrl}/profiles/${id}/`);
  }

  /** POST new profile (max 3 per account). */
  addProfile(payload: Partial<Models.Profile>): Observable<Models.Profile> {
    return this.http.post<Models.Profile>(`${this.apiBaseUrl}/profiles/`, payload);
  }

  /** PATCH profile. */
  updateProfile(id: number, payload: Partial<Models.Profile>): Observable<Models.Profile> {
    return this.http.patch<Models.Profile>(`${this.apiBaseUrl}/profiles/${id}/`, payload);
  }

  /** DELETE profile. */
  deleteProfile(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiBaseUrl}/profiles/${id}/`);
  }

  // ---- videos ----

  /** GET films visible to the user. */
  getVideos(): Observable<Interfaces.Video[]> {
    return this.http.get<Interfaces.Video[]>(`${this.apiBaseUrl}/videos/`);
  }

  /** GET film or episode by key (fresh signed stream URL). */
  getVideo(key: string): Observable<Interfaces.Video> {
    return this.http.get<Interfaces.Video>(`${this.apiBaseUrl}/videos/${key}/`);
  }

  /** GET series visible to the user. */
  getSeries(): Observable<Interfaces.Series[]> {
    return this.http.get<Interfaces.Series[]>(`${this.apiBaseUrl}/series/`);
  }

  /** GET series with its episodes. */
  getSeriesDetail(key: string): Observable<Interfaces.SeriesDetail> {
    return this.http.get<Interfaces.SeriesDetail>(`${this.apiBaseUrl}/series/${key}/`);
  }

  // ---- playback ----

  /** GET saved position (404 if never watched). */
  getProgress(profileId: number, videoKey: string): Observable<Interfaces.WatchProgress> {
    return this.http.get<Interfaces.WatchProgress>(`${this.apiBaseUrl}/profiles/${profileId}/progress/${videoKey}/`);
  }

  /** PUT position in seconds (backend marks >= 95 % as completed). */
  saveProgress(profileId: number, videoKey: string, position: number): Observable<Interfaces.WatchProgress> {
    return this.http.put<Interfaces.WatchProgress>(`${this.apiBaseUrl}/profiles/${profileId}/progress/${videoKey}/`, { position });
  }

  /** DELETE position (counts as never watched). */
  deleteProgress(profileId: number, videoKey: string): Observable<void> {
    return this.http.delete<void>(`${this.apiBaseUrl}/profiles/${profileId}/progress/${videoKey}/`);
  }

  /** GET unfinished films / next episodes, newest first. */
  getContinueWatching(profileId: number): Observable<Interfaces.ContinueWatchingItem[]> {
    return this.http.get<Interfaces.ContinueWatchingItem[]>(`${this.apiBaseUrl}/profiles/${profileId}/continue-watching/`);
  }

  /** GET categories in display order (only those with visible films/series). */
  getCategories(): Observable<Interfaces.Category[]> {
    return this.http.get<Interfaces.Category[]>(`${this.apiBaseUrl}/categories/`);
  }

  // ---- watchlist ----

  /** GET watchlist videos of profile, newest first. */
  getWatchlist(profileId: number): Observable<Interfaces.Video[]> {
    return this.http.get<Interfaces.Video[]>(`${this.apiBaseUrl}/profiles/${profileId}/watchlist/`);
  }

  /** POST add video to watchlist. */
  addToWatchlist(profileId: number, videoKey: string): Observable<void> {
    return this.http.post<void>(`${this.apiBaseUrl}/profiles/${profileId}/watchlist/`, { video_key: videoKey });
  }

  /** DELETE video from watchlist. */
  removeFromWatchlist(profileId: number, videoKey: string): Observable<void> {
    return this.http.delete<void>(`${this.apiBaseUrl}/profiles/${profileId}/watchlist/${videoKey}/`);
  }

  // ---- contact ----

  /** POST contact form (public). */
  contact(first_name: string, last_name: string, company: string, email: string, message: string): Observable<DetailResponse> {
    return this.http.post<DetailResponse>(`${this.apiBaseUrl}/contact/`, { first_name, last_name, company, email, message });
  }

}
