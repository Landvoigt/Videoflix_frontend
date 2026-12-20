import { Injectable, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { TimeoutError } from 'rxjs';
import { AlertService } from './alert.service';
import { SessionExpiredError } from '../utils/errors';

@Injectable({
  providedIn: 'root'
})
export class ErrorService {
  readonly UNEXPECTED_ERROR: string = 'An unexpected error occurred. Please try again later.';
  readonly NO_RESPONSE: string = 'The server did not respond. Please check your connection.';
  readonly TOO_MANY_REQUESTS: string = 'Too many attempts. Please wait a moment and try again.';

  private readonly alert = inject(AlertService);

  /** Shows the backend's message for this error (or a generic one). */
  handleError(error: unknown): void {
    if (error instanceof SessionExpiredError) return; // user was already told
    this.log(error);
    this.alert.showError(this.messageOf(error));
  }

  /**
   * User-facing text from a DRF error response:
   * `detail`, `non_field_errors` or the first field error ("Username: This username is already taken.").
   */
  messageOf(error: unknown): string {
    if (error instanceof TimeoutError) return this.NO_RESPONSE;
    if (!(error instanceof HttpErrorResponse)) return this.UNEXPECTED_ERROR;
    if (error.status === 0) return this.NO_RESPONSE;
    if (error.status === 429) return this.TOO_MANY_REQUESTS;
    if (error.status >= 500) return this.UNEXPECTED_ERROR;
    return this.firstMessage(error.error) ?? this.UNEXPECTED_ERROR;
  }

  /** First readable message in a DRF error body. */
  private firstMessage(body: unknown, field?: string): string | null {
    if (typeof body === 'string') {
      return field && field !== 'detail' && field !== 'non_field_errors' ? `${this.label(field)}: ${body}` : body;
    }
    if (Array.isArray(body)) {
      return body.length ? this.firstMessage(body[0], field) : null;
    }
    if (body && typeof body === 'object') {
      const entries = Object.entries(body).filter(([key]) => key !== 'code');
      for (const [key, value] of entries) {
        const message = this.firstMessage(value, key);
        if (message) return message;
      }
    }
    return null;
  }

  /** `first_name` -> `First name`. */
  private label(field: string): string {
    const text = field.replace(/_/g, ' ');
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  /** 5xx/network -> console.error; other HTTP errors -> warn only. */
  private log(error: unknown): void {
    if (!(error instanceof HttpErrorResponse)) {
      console.error(error);
    } else if (error.status === 0 || error.status >= 500) {
      console.error(error);
    } else {
      console.warn(`HTTP ${error.status}: ${error.url}`);
    }
  }

}
