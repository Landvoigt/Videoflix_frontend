import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, catchError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { ErrorService } from './error.service';

import * as Interfaces from '../interfaces';
import * as Models from '../models';

@Injectable({
  providedIn: 'root'
})
export class RestService {
  private readonly baseUrl: string = environment.BASE_URL;
  private readonly apiBaseUrl: string = environment.API_BASE_URL;

  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly error = inject(ErrorService);

  /** Backend base URL (for media). */
  getBaseUrl(): string {
    return this.baseUrl;
  }

  /** POST register. */
  register(email: string, password: string): Observable<any> {
    return this.http.post(`${this.apiBaseUrl}/register/`, { email, password });
  }

  /** POST login, returns token. */
  login(identifier: string, password: string): Observable<{ token: string }> {
    return this.http.post<{ token: string }>(`${this.apiBaseUrl}/login/`, { identifier, password });
  }

  /** POST request password reset mail. */
  sendMail(email: string): Observable<any> {
    return this.http.post(`${this.apiBaseUrl}/password_reset/`, { email });
  }

  /** POST validate password reset token. */
  validateResetToken(token: string): Observable<{ valid: boolean }> {
    return this.http.post<{ valid: boolean }>(`${this.apiBaseUrl}/password_reset/validate/`, { token });
  }

  /** POST set new password. */
  resetPassword(token: string, password: string): Observable<any> {
    return this.http.post(`${this.apiBaseUrl}/password_reset/confirm/`, { token, password });
  }

  /** POST new username. */
  updateUsername(new_username: string): Observable<any> {
    return this.http.post(`${this.apiBaseUrl}/update_username/`, { new_username }, { headers: this.getHeaders() })
      .pipe(catchError(this.error.handleApiError));
  }

  /** GET profiles of user. */
  getProfiles(): Observable<Models.Profile[]> {
    return this.http.get<Models.Profile[]>(`${this.apiBaseUrl}/profiles/`, { headers: this.getHeaders() })
      .pipe(catchError(this.error.handleApiError));
  }

  /** GET single profile. */
  getProfile(id: number): Observable<Models.Profile> {
    return this.http.get<Models.Profile>(`${this.apiBaseUrl}/profiles/${id}/`, { headers: this.getHeaders() })
      .pipe(catchError(this.error.handleApiError));
  }

  /** POST new profile. */
  addProfile(payload: Partial<Models.Profile>): Observable<any> {
    return this.http.post(`${this.apiBaseUrl}/profiles/`, payload, { headers: this.getHeaders() })
      .pipe(catchError(this.error.handleApiError));
  }

  /** PATCH profile. */
  updateProfile(id: number, payload: Partial<Models.Profile>): Observable<Models.Profile> {
    return this.http.patch<Models.Profile>(`${this.apiBaseUrl}/profiles/${id}/`, payload, { headers: this.getHeaders() })
      .pipe(catchError(this.error.handleApiError));
  }

  /** DELETE profile. */
  deleteProfile(id: number): Observable<any> {
    return this.http.delete(`${this.apiBaseUrl}/profiles/${id}/`, { headers: this.getHeaders() })
      .pipe(catchError(this.error.handleApiError));
  }

  /** GET video info list. */
  getVideoData(): Observable<Interfaces.VideoData[]> {
    return this.http.get<Interfaces.VideoData[]>(`${this.apiBaseUrl}/video/info/`)
      .pipe(catchError(this.error.handleApiError));
  }

  /** POST contact form. */
  contact(firstName: string, lastName: string, company: string, email: string, message: string): Observable<any> {
    return this.http.post(`${this.apiBaseUrl}/contact/`, { firstName, lastName, company, email, message });
  }

  /** JSON headers with `Authorization` if logged in. */
  private getHeaders(): HttpHeaders {
    let headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const token = this.auth.getAuthenticationToken();
    if (token) headers = headers.set('Authorization', token);
    return headers;
  }

}
