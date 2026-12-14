import { ChangeDetectorRef, Component, ChangeDetectionStrategy, OnInit, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ReactiveFormsModule, FormGroup, Validators, FormControl } from '@angular/forms';
import { finalize } from 'rxjs';
import { RestService } from '../services/rest.service';
import { ErrorService } from '../services/error.service';
import { AuthService } from '../services/auth.service';
import { AlertService } from '../services/alert.service';
import { NavigationService } from '../services/navigation.service';

import * as Interfaces from '../interfaces';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './login.component.scss'
})
export class LoginComponent implements OnInit {
  readonly loginForm = new FormGroup<Interfaces.LoginFormModel>({
    identifier: new FormControl(null, [Validators.required]),
    password: new FormControl(null, [Validators.required]),
  });

  loading: boolean = false;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly route = inject(ActivatedRoute);
  private readonly rest = inject(RestService);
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

  /** Shows success alert after email verification. */
  ngOnInit(): void {
    if (this.route.snapshot.queryParamMap.get('verified') === 'true') {
      this.alert.showAlert('User verified successfully! You can now login', 'success');
    }
  }

  /** Logs in, stores token. */
  onSubmit() {
    if (this.loginForm.invalid) return;

    const { identifier, password } = this.loginForm.value;
    this.setLoading(true);
    this.rest.login(identifier!, password!)
      .pipe(finalize(() => this.setLoading(false)))
      .subscribe({
        next: (response) => this.auth.login(response.token),
        error: (err) => this.error.handleLoginError(err)
      });
  }

  /** Sets loading flag, re-renders. */
  private setLoading(value: boolean): void {
    this.loading = value;
    this.cdr.detectChanges();
  }
}
