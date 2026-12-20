import { ChangeDetectorRef, Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ReactiveFormsModule, FormGroup, Validators, FormControl } from '@angular/forms';
import { finalize } from 'rxjs';
import { RestService } from '../services/rest.service';
import { AlertService } from '../services/alert.service';
import { ErrorService } from '../services/error.service';
import { NavigationService } from '../services/navigation.service';
import { EmailRegex } from '../utils/regex';
import { BackgroundGlowComponent } from '../background-glow/background-glow.component';

import * as Interfaces from '../interfaces';

/** Asks for an email address to send a link to: new password, or (route data `verification`) confirm the email. */
@Component({
  selector: 'app-send-mail',
  imports: [ReactiveFormsModule, BackgroundGlowComponent],
  templateUrl: './send-mail.component.html',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class SendMailComponent {
  loading: boolean = false;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly rest = inject(RestService);
  private readonly error = inject(ErrorService);
  private readonly alert = inject(AlertService);
  readonly navService = inject(NavigationService);

  readonly verification: boolean = !!inject(ActivatedRoute).snapshot.data['verification'];
  readonly sendMailForm = new FormGroup<Interfaces.SendMailFormModel>({
    email: new FormControl(this.navService.passedEmail || null, [Validators.required, Validators.pattern(EmailRegex)]),
  });

  get emailFormField() {
    return this.sendMailForm.get('email');
  }

  /** Requests the email, opens login. */
  onSubmit() {
    if (this.sendMailForm.invalid) return;

    const { email } = this.sendMailForm.value;
    this.setLoading(true);
    this.requestEmail(email!.trim())
      .pipe(finalize(() => this.setLoading(false)))
      .subscribe({
        next: (response) => {
          this.alert.showAlert(response.detail, 'success');
          this.navService.login();
        },
        error: (err) => this.error.handleError(err)
      });
  }

  private requestEmail(email: string) {
    return this.verification ? this.rest.resendVerification(email) : this.rest.requestPasswordReset(email);
  }

  /** Sets loading flag, re-renders. */
  private setLoading(value: boolean): void {
    this.loading = value;
    this.cdr.detectChanges();
  }
}
