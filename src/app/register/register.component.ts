import { ChangeDetectorRef, Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { ReactiveFormsModule, FormGroup, Validators, FormControl } from '@angular/forms';
import { finalize } from 'rxjs';
import { RestService } from '../services/rest.service';
import { ErrorService } from '../services/error.service';
import { NavigationService } from '../services/navigation.service';
import { EmailRegex, PasswordRegex } from '../utils/regex';
import { passwordMatchValidator } from '../utils/validators';

import * as Interfaces from '../interfaces';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule],
  templateUrl: './register.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './register.component.scss'
})
export class RegisterComponent {
  readonly registerForm = new FormGroup<Interfaces.RegisterFormModel>(
    {
      email: new FormControl(null, [Validators.required, Validators.pattern(EmailRegex)]),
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

  get passwordFormField() {
    return this.registerForm.get('password');
  }

  get confirmPasswordFormField() {
    return this.registerForm.get('confirmPassword');
  }

  /** Registers user, opens confirmation page. */
  onSubmit() {
    if (this.registerForm.invalid) return;

    const { email, password } = this.registerForm.value;
    this.setLoading(true);
    this.rest.register(email!, password!)
      .pipe(finalize(() => this.setLoading(false)))
      .subscribe({
        next: () => this.navService.registerSuccess(),
        error: (err) => this.error.handleRegisterError(err)
      });
  }

  /** Sets loading flag, re-renders. */
  private setLoading(value: boolean): void {
    this.loading = value;
    this.cdr.detectChanges();
  }
}
