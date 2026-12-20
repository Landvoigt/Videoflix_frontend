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
import { MazeBackgroundComponent } from '../maze-background/maze-background.component';

import * as Interfaces from '../interfaces';

/** Target of the link in the reset email: `/reset-password?uid=…&token=…`. */
@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, MazeBackgroundComponent],
  templateUrl: './reset-password.component.html',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class ResetPasswordComponent implements OnInit {
  readonly resetPasswordForm = new FormGroup<Interfaces.ResetPasswordFormModel>(
    {
      password: new FormControl(null, [Validators.required, Validators.pattern(PasswordRegex)]),
      confirmPassword: new FormControl(null, [Validators.required]),
    },
    { validators: passwordMatchValidator('password', 'confirmPassword') }
  );

  uid: string | null = null;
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

  /** Reads uid + token from the link (backend checks them on submit). */
  ngOnInit(): void {
    this.uid = this.route.snapshot.queryParamMap.get('uid');
    this.token = this.route.snapshot.queryParamMap.get('token');
    if (!this.uid || !this.token) {
      this.alert.showError('This link is invalid or has expired.');
      this.navService.sendMail();
    }
  }

  /** Sets new password, opens login. */
  onSubmit(): void {
    if (this.resetPasswordForm.invalid || !this.uid || !this.token) return;

    const { password } = this.resetPasswordForm.value;
    this.setLoading(true);
    this.rest.confirmPasswordReset(this.uid, this.token, password!)
      .pipe(finalize(() => this.setLoading(false)))
      .subscribe({
        next: (response) => {
          this.alert.showAlert(response.detail, 'success');
          this.navService.login();
        },
        error: (err) => this.error.handleError(err)
      });
  }

  /** Sets loading flag, re-renders. */
  private setLoading(value: boolean): void {
    this.loading = value;
    this.cdr.detectChanges();
  }
}
