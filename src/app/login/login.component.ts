import { ChangeDetectorRef, Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormGroup, Validators, FormControl } from '@angular/forms';
import { finalize } from 'rxjs';
import { ErrorService } from '../services/error.service';
import { AuthService } from '../services/auth.service';
import { NavigationService } from '../services/navigation.service';

import * as Interfaces from '../interfaces';

@Component({
  selector: 'app-login',
  imports: [RouterLink, ReactiveFormsModule],
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './login.component.scss'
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
        error: (err) => this.error.handleError(err)
      });
  }

  /** Sets loading flag, re-renders. */
  private setLoading(value: boolean): void {
    this.loading = value;
    this.cdr.detectChanges();
  }
}
