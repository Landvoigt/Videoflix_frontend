import { ChangeDetectorRef, Component, ChangeDetectionStrategy, OnInit, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, finalize } from 'rxjs';
import { NavbarComponent } from '../navbar/navbar.component';
import { FooterComponent } from '../footer/footer.component';
import { RestService } from '../services/rest.service';
import { AuthService } from '../services/auth.service';
import { AlertService } from '../services/alert.service';
import { ErrorService } from '../services/error.service';
import { ProfileService } from '../services/profile.service';
import { PasswordRegex, UsernameRegex } from '../utils/regex';
import { passwordMatchValidator } from '../utils/validators';

import * as Interfaces from '../interfaces';

type Section = 'details' | 'password' | 'delete';

/** Account settings: personal data, password, account deletion. */
@Component({
  selector: 'app-account',
  imports: [ReactiveFormsModule, NavbarComponent, FooterComponent],
  templateUrl: './account.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './account.component.scss'
})
export class AccountComponent implements OnInit {
  readonly detailsForm = new FormGroup<Interfaces.AccountFormModel>({
    username: new FormControl(null, [Validators.required, Validators.pattern(UsernameRegex)]),
    first_name: new FormControl('', [Validators.maxLength(150)]),
    last_name: new FormControl('', [Validators.maxLength(150)]),
  });

  readonly passwordForm = new FormGroup<Interfaces.PasswordChangeFormModel>(
    {
      current_password: new FormControl(null, [Validators.required]),
      password: new FormControl(null, [Validators.required, Validators.pattern(PasswordRegex)]),
      confirmPassword: new FormControl(null, [Validators.required]),
    },
    { validators: passwordMatchValidator('password', 'confirmPassword') }
  );

  readonly deleteForm = new FormGroup<Interfaces.DeleteAccountFormModel>({
    password: new FormControl(null, [Validators.required]),
  });

  user: Interfaces.User | null = null;
  loading: boolean = true;
  saving: Section | null = null;
  confirmDelete: boolean = false;
  closeMenu: boolean = false;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly rest = inject(RestService);
  private readonly auth = inject(AuthService);
  private readonly alert = inject(AlertService);
  private readonly error = inject(ErrorService);
  private readonly profileService = inject(ProfileService);

  /** Loads account; after a reload also the selected profile (for the navbar). */
  ngOnInit(): void {
    this.rest.getAccount()
      .pipe(finalize(() => this.render(() => this.loading = false)))
      .subscribe({
        next: (user) => this.setUser(user),
        error: (err) => this.error.handleError(err)
      });

    if (!this.profileService.profileSelected && this.profileService.storedProfileId) {
      this.profileService.restoreProfile().subscribe({ error: () => { } });
    }
  }

  /** True if field was touched and has this error. */
  hasError(form: FormGroup, field: string, error: string): boolean {
    const control = form.get(field);
    return !!control && (control.dirty || control.touched) && control.hasError(error);
  }

  /** PATCH username / names. */
  saveDetails(): void {
    if (this.detailsForm.invalid || this.detailsForm.pristine) return;
    const { username, first_name, last_name } = this.detailsForm.getRawValue();

    this.run('details', this.rest.updateAccount({
      username: username!.trim(),
      first_name: (first_name ?? '').trim(),
      last_name: (last_name ?? '').trim(),
    }), (user) => {
      this.setUser(user);
      this.alert.showAlert('Your account has been updated.', 'success');
    });
  }

  /** Changes password (other devices get logged out). */
  changePassword(): void {
    if (this.passwordForm.invalid) return;
    const { current_password, password } = this.passwordForm.getRawValue();

    this.run('password', this.auth.changePassword(current_password!, password!), (session) => {
      this.passwordForm.reset();
      this.setUser(session.user);
      this.alert.showAlert('Your password has been changed. Other devices have been logged out.', 'success');
    });
  }

  /** Shows the password confirmation for deletion. */
  askDelete(): void {
    this.confirmDelete = true;
  }

  /** Hides the deletion confirmation. */
  cancelDelete(): void {
    this.confirmDelete = false;
    this.deleteForm.reset();
  }

  /** Deletes the account for good. */
  deleteAccount(): void {
    if (this.deleteForm.invalid) return;
    const { password } = this.deleteForm.getRawValue();

    this.run('delete', this.auth.deleteAccount(password!), () => {
      this.alert.showAlert('Your account has been deleted.', 'success');
    });
  }

  /** Pulses `closeMenu` so the navbar closes its menus. */
  closeUserMenu() {
    this.closeMenu = true;
    setTimeout(() => this.render(() => this.closeMenu = false), 10);
  }

  /** Shows account data in the form, keeps it for the session. */
  private setUser(user: Interfaces.User): void {
    this.user = user;
    this.auth.user.set(user);
    this.detailsForm.reset({ username: user.username, first_name: user.first_name, last_name: user.last_name });
    this.cdr.detectChanges();
  }

  /** Runs request with saving state of a section. */
  private run<T>(section: Section, request: Observable<T>, onSuccess: (result: T) => void): void {
    this.render(() => this.saving = section);
    request
      .pipe(finalize(() => this.render(() => this.saving = null)))
      .subscribe({
        next: (result) => onSuccess(result),
        error: (err) => this.error.handleError(err)
      });
  }

  /** Applies change, re-renders. */
  private render(change: () => void): void {
    change();
    this.cdr.detectChanges();
  }
}
