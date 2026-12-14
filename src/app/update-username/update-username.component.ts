import { ChangeDetectorRef, Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { RestService } from '../services/rest.service';
import { AlertService } from '../services/alert.service';
import { ErrorService } from '../services/error.service';
import { NavigationService } from '../services/navigation.service';

import * as Interfaces from '../interfaces';

@Component({
  selector: 'app-update-username',
  imports: [ReactiveFormsModule],
  templateUrl: './update-username.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './update-username.component.scss'
})
export class UpdateUsernameComponent {
  readonly updateUsernameForm = new FormGroup<Interfaces.UpdateUsernameFormModel>({
    username: new FormControl(null, [Validators.required, Validators.minLength(3)]),
  });

  loading: boolean = false;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly rest = inject(RestService);
  private readonly error = inject(ErrorService);
  private readonly alert = inject(AlertService);
  readonly navService = inject(NavigationService);

  get usernameFormField() {
    return this.updateUsernameForm.get('username');
  }

  /** Saves new username, opens profile selection. */
  onSubmit() {
    if (this.updateUsernameForm.invalid) return;

    const { username } = this.updateUsernameForm.value;
    this.setLoading(true);
    this.rest.updateUsername(username!)
      .pipe(finalize(() => this.setLoading(false)))
      .subscribe({
        next: () => {
          this.alert.showAlert('Username updated successfully!', 'success');
          this.navService.profiles();
        },
        error: (err) => this.error.handleUpdateUsernameError(err)
      });
  }

  /** Sets loading flag, re-renders. */
  private setLoading(value: boolean): void {
    this.loading = value;
    this.cdr.detectChanges();
  }
}
