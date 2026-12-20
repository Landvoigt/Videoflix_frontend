import { ChangeDetectorRef, Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { ReactiveFormsModule, FormGroup, Validators, FormControl } from '@angular/forms';
import { finalize } from 'rxjs';
import { ErrorService } from '../services/error.service';
import { AlertService } from '../services/alert.service';
import { AuthService } from '../services/auth.service';
import { NavigationService } from '../services/navigation.service';
import { MazeBackgroundComponent } from '../maze-background/maze-background.component';

import * as Interfaces from '../interfaces';

@Component({
  selector: 'app-login',
  imports: [RouterLink, ReactiveFormsModule, MazeBackgroundComponent],
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class LoginComponent {
  readonly loginForm = new FormGroup<Interfaces.LoginFormModel>({
    identifier: new FormControl(null, [Validators.required]),
    password: new FormControl(null, [Validators.required]),
  });

  loading: boolean = false;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly error = inject(ErrorService);
  private readonly auth = inject(AuthService);
  private readonly alert = inject(AlertService);
  readonly navService = inject(NavigationService);

  get identifierFormField() {
    return this.loginForm.get('identifier');
  }

  get passwordFormField() {
    return this.loginForm.get('password');
  }

  /** Logs in with email or username, opens profile selection. */
  onSubmit() {
    if (this.loginForm.invalid) return;

    const { identifier, password } = this.loginForm.value;
    this.setLoading(true);
    this.auth.login(identifier!.trim(), password!)
      .pipe(finalize(() => this.setLoading(false)))
      .subscribe({
        next: () => this.navService.profiles(),
        error: (err) => this.isUnconfirmed(err) ? this.offerNewLink(identifier!.trim()) : this.error.handleError(err)
      });
  }

  /** Right password, but the email address was never confirmed. */
  private isUnconfirmed(error: unknown): boolean {
    return error instanceof HttpErrorResponse && error.error?.code === 'email_not_verified';
  }

  private offerNewLink(identifier: string): void {
    const email = identifier.includes('@') ? identifier : '';
    this.alert.showAlert('Please confirm your email address first.', 'warning', {
      label: 'Send new link',
      run: () => this.navService.resendVerification(email)
    });
  }

  /** Sets loading flag, re-renders. */
  private setLoading(value: boolean): void {
    this.loading = value;
    this.cdr.detectChanges();
  }
}
