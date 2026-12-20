import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

import * as Interfaces from '../interfaces';

@Injectable({
  providedIn: 'root'
})
export class AlertService {
  private alertSubject = new BehaviorSubject<Interfaces.Alert | null>(null);
  private hideTimeoutId: ReturnType<typeof setTimeout> | null = null;

  /** Alerts stay at least this long (ms), longer texts get more time to read. */
  readonly MIN_DURATION: number = 4000;
  readonly DURATION_PER_CHARACTER: number = 70;
  /** Alerts with a button stay long enough to use it (ms). */
  readonly ACTION_DURATION: number = 8000;

  /** Stream of current alert (null = none). */
  getAlert(): Observable<Interfaces.Alert | null> {
    return this.alertSubject.asObservable();
  }

  /** Shows error alert. */
  showError(error: string): void {
    this.showAlert(error, 'error');
  }

  /** Shows alert (optionally with a button), replaces the previous one, hides it after a while. */
  showAlert(message: string, type: Interfaces.Alert['type'], action?: Interfaces.AlertAction): void {
    this.cancelHide();
    this.alertSubject.next({ message, type, action });
    this.hideTimeoutId = setTimeout(() => this.clearAlert(), this.duration(message, action));
  }

  /** Clears current alert. */
  clearAlert() {
    this.cancelHide();
    this.alertSubject.next(null);
  }

  private duration(message: string, action?: Interfaces.AlertAction): number {
    return Math.max(this.MIN_DURATION, message.length * this.DURATION_PER_CHARACTER, action ? this.ACTION_DURATION : 0);
  }

  /** Stops pending auto-hide. */
  private cancelHide(): void {
    if (this.hideTimeoutId !== null) clearTimeout(this.hideTimeoutId);
    this.hideTimeoutId = null;
  }
}
