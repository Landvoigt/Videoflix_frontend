import { Injectable, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { AlertService } from './alert.service';

type ErrorHandlers = { [status: number]: (error: HttpErrorResponse) => void };

@Injectable({
  providedIn: 'root'
})
export class ErrorService {
  readonly UNEXPECTED_ERROR: string = 'An unexpected error occurred. Please try again later.';
  readonly NO_RESPONSE: string = 'The server did not respond. Please check your connection.';

  private readonly alert = inject(AlertService);

  /** `catchError` handler for authorized API calls: alerts on 401, rethrows. */
  readonly handleApiError = (error: HttpErrorResponse): Observable<never> => {
    if (error.status === 401) {
      this.alert.showError('You are not authorized!');
    }
    return throwError(() => error);
  };

  /** Runs handler for status; falls back to generic messages. */
  handleHttpError(error: HttpErrorResponse, errorHandlers: ErrorHandlers): void {
    if (error.status === 0) {
      this.alert.showError(this.NO_RESPONSE);
      return;
    }
    const errorHandler = errorHandlers[error.status];
    if (errorHandler) {
      errorHandler(error);
    } else {
      this.alert.showError(this.UNEXPECTED_ERROR);
    }
  }

  /** Register errors. */
  handleRegisterError(error: HttpErrorResponse): void {
    this.handleHttpError(error, {
      400: () => this.alert.showError('Email and password are required.'),
      409: () => this.alert.showError('This user already exists.'),
      500: () => this.alert.showError('Error creating user. Please try again later.'),
    });
  }

  /** Login errors. */
  handleLoginError(error: HttpErrorResponse): void {
    this.handleHttpError(error, {
      400: (err) => {
        const messages: Record<string, string> = {
          'Please provide email or username and password': 'Please provide email or username and password.',
          'Invalid email': 'Invalid email!',
          'Invalid username': 'Invalid username!',
        };
        this.alert.showError(messages[err.error?.error] ?? this.UNEXPECTED_ERROR);
      },
      401: () => this.alert.showError('Invalid password!'),
      403: () => this.alert.showError('Not verified. Please verify your email first.'),
    });
  }

  /** Password reset mail errors. */
  handleSendMailError(error: HttpErrorResponse): void {
    this.handleHttpError(error, {
      400: () => this.alert.showError('No existing user with the given email.'),
    });
  }

  /** Password reset errors. */
  handleResetPasswordError(error: HttpErrorResponse): void {
    this.handleHttpError(error, {
      400: () => this.alert.showError('No existing user with the given email.'),
    });
  }

  /** Username update errors. */
  handleUpdateUsernameError(error: HttpErrorResponse): void {
    this.handleHttpError(error, {
      400: () => this.alert.showError('New username is required.'),
      409: () => this.alert.showError('Username already taken.'),
    });
  }

  /** Contact form errors. */
  handleContactError(error: HttpErrorResponse): void {
    this.handleHttpError(error, {
      400: () => this.alert.showError('Invalid data submitted. Please check your inputs.'),
      500: () => this.alert.showError('Server error. Please try again later.'),
    });
  }

}
