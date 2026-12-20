import { ChangeDetectorRef, Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { ReactiveFormsModule, FormGroup, Validators, FormControl } from '@angular/forms';
import { finalize } from 'rxjs';
import { RestService } from '../services/rest.service';
import { ErrorService } from '../services/error.service';
import { NavigationService } from '../services/navigation.service';
import { EmailRegex, PasswordRegex, UsernameRegex } from '../utils/regex';
import { passwordMatchValidator } from '../utils/validators';
import { BackgroundGlowComponent } from '../background-glow/background-glow.component';

import * as Interfaces from '../interfaces';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, BackgroundGlowComponent],
  templateUrl: './register.component.html',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class RegisterComponent {
  readonly registerForm = new FormGroup<Interfaces.RegisterFormModel>(
    {
      email: new FormControl(null, [Validators.required, Validators.pattern(EmailRegex)]),
      username: new FormControl(null, [Validators.required, Validators.pattern(UsernameRegex)]),
      password: new FormControl(null, [Validators.required, Validators.pattern(PasswordRegex)]),
      confirmPassword: new FormControl(null, [Validators.required]),
    },
    { validators: passwordMatchValidator('password', 'confirmPassword') }
  );

  loading: boolean = false;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly rest = inject(RestService);
  private readonly error = inject(ErrorService);
  readonly navService = inject(NavigationService);

  get emailFormField() {
    return this.registerForm.get('email');
  }

  get usernameFormField() {
    return this.registerForm.get('username');
  }

  get passwordFormField() {
    return this.registerForm.get('password');
  }

  get confirmPasswordFormField() {
    return this.registerForm.get('confirmPassword');
  }

  /** Registers user (backend sends verification email), opens confirmation page. */
  onSubmit() {
    if (this.registerForm.invalid) return;

    const { email, username, password } = this.registerForm.value;
    this.setLoading(true);
    this.rest.register(email!.trim(), username!.trim(), password!)
      .pipe(finalize(() => this.setLoading(false)))
      .subscribe({
        next: () => this.navService.registerSuccess(email!.trim()),
        error: (err) => this.error.handleError(err)
      });
  }

  /** Sets loading flag, re-renders. */
  private setLoading(value: boolean): void {
    this.loading = value;
    this.cdr.detectChanges();
  }
}
