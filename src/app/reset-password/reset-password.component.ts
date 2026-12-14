import { ChangeDetectorRef, Component, ChangeDetectionStrategy, OnInit, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { RestService } from '../services/rest.service';
import { AlertService } from '../services/alert.service';
import { ErrorService } from '../services/error.service';
import { NavigationService } from '../services/navigation.service';
import { PasswordRegex } from '../utils/regex';
import { passwordMatchValidator } from '../utils/validators';

import * as Interfaces from '../interfaces';

@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule],
  templateUrl: './reset-password.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './reset-password.component.scss'
})
export class ResetPasswordComponent implements OnInit {
  readonly resetPasswordForm = new FormGroup<Interfaces.ResetPasswordFormModel>(
    {
      password: new FormControl(null, [Validators.required, Validators.pattern(PasswordRegex)]),
      confirmPassword: new FormControl(null, [Validators.required]),
    },
    { validators: passwordMatchValidator('password', 'confirmPassword') }
  );

  token: string | null = null;
  loading: boolean = false;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly route = inject(ActivatedRoute);
  private readonly rest = inject(RestService);
  private readonly error = inject(ErrorService);
  private readonly alert = inject(AlertService);
  readonly navService = inject(NavigationService);

  get passwordFormField() {
    return this.resetPasswordForm.get('password');
  }

  get confirmPasswordFormField() {
    return this.resetPasswordForm.get('confirmPassword');
  }

  /** Validates token from URL, opens error page if invalid. */
  ngOnInit(): void {
    this.token = this.route.snapshot.queryParamMap.get('token');
    if (!this.token) {
      this.navService.error({ queryParams: { message: 'Token not provided' } });
      return;
    }

    this.rest.validateResetToken(this.token).subscribe({
      next: (response) => {
        if (!response.valid) {
          this.navService.error({ queryParams: { message: 'Invalid or expired token' } });
        }
      },
      error: () => this.navService.error({ queryParams: { message: 'Error validating token' } })
    });
  }

  /** Sets new password, opens login. */
  onSubmit(): void {
    if (this.resetPasswordForm.invalid || !this.token) return;

    const { password } = this.resetPasswordForm.value;
    this.setLoading(true);
    this.rest.resetPassword(this.token, password!)
      .pipe(finalize(() => this.setLoading(false)))
      .subscribe({
        next: () => {
          this.alert.showAlert('Password reset successfully!', 'success');
          this.navService.login();
        },
        error: (err) => this.error.handleResetPasswordError(err)
      });
  }

  /** Sets loading flag, re-renders. */
  private setLoading(value: boolean): void {
    this.loading = value;
    this.cdr.detectChanges();
  }
}
