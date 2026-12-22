import { ChangeDetectorRef, Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { NavbarComponent } from '../navbar/navbar.component';
import { FooterComponent } from '../footer/footer.component';
import { MazeBackgroundComponent } from '../maze-background/maze-background.component';
import { AlertService } from '../services/alert.service';
import { RestService } from '../services/rest.service';
import { ErrorService } from '../services/error.service';
import { EmailRegex, NameRegex } from '../utils/regex';

import * as Interfaces from '../interfaces';

@Component({
  selector: 'app-contact',
  imports: [ReactiveFormsModule, NavbarComponent, FooterComponent, MazeBackgroundComponent],
  templateUrl: './contact.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  // page and footer fill the screen together, without scrolling when the page is short
  host: { class: 'flex min-h-dvh flex-col' }
})
export class ContactComponent {
  readonly contactForm = new FormGroup<Interfaces.ContactFormModel>({
    firstName: new FormControl(null, [Validators.required, Validators.pattern(NameRegex)]),
    lastName: new FormControl(null, [Validators.required, Validators.pattern(NameRegex)]),
    company: new FormControl(null),
    email: new FormControl(null, [Validators.required, Validators.pattern(EmailRegex)]),
    message: new FormControl(null, [Validators.required]),
  });

  loading: boolean = false;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly rest = inject(RestService);
  private readonly error = inject(ErrorService);
  private readonly alert = inject(AlertService);

  get firstNameFormField() {
    return this.contactForm.get('firstName');
  }

  get lastNameFormField() {
    return this.contactForm.get('lastName');
  }

  get emailFormField() {
    return this.contactForm.get('email');
  }

  get messageFormField() {
    return this.contactForm.get('message');
  }

  /** Sends contact form. */
  onSubmit() {
    if (this.contactForm.invalid) return;

    const { firstName, lastName, company, email, message } = this.contactForm.value;
    this.setLoading(true);
    this.rest.contact(firstName!.trim(), lastName!.trim(), company?.trim() ?? '', email!.trim(), message!)
      .pipe(finalize(() => this.setLoading(false)))
      .subscribe({
        next: (response) => {
          this.alert.showAlert(response.detail, 'success');
          this.contactForm.reset();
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
