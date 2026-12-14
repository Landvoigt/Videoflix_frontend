import { ChangeDetectorRef, Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { ReactiveFormsModule, FormGroup, Validators, FormControl } from '@angular/forms';
import { finalize } from 'rxjs';
import { RestService } from '../services/rest.service';
import { AlertService } from '../services/alert.service';
import { ErrorService } from '../services/error.service';
import { NavigationService } from '../services/navigation.service';
import { EmailRegex } from '../utils/regex';

import * as Interfaces from '../interfaces';

@Component({
  selector: 'app-send-mail',
  imports: [ReactiveFormsModule],
  templateUrl: './send-mail.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './send-mail.component.scss'
})
export class SendMailComponent {
  readonly sendMailForm = new FormGroup<Interfaces.SendMailFormModel>({
    email: new FormControl(null, [Validators.required, Validators.pattern(EmailRegex)]),
  });

  loading: boolean = false;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly rest = inject(RestService);
  private readonly error = inject(ErrorService);
  private readonly alert = inject(AlertService);
  readonly navService = inject(NavigationService);

  get emailFormField() {
    return this.sendMailForm.get('email');
  }

  /** Requests password reset mail. */
  onSubmit() {
    if (this.sendMailForm.invalid) return;

    const { email } = this.sendMailForm.value;
    this.setLoading(true);
    this.rest.requestPasswordReset(email!.trim())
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
