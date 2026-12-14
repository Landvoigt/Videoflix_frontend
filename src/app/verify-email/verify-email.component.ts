import { ChangeDetectorRef, Component, ChangeDetectionStrategy, OnInit, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { RestService } from '../services/rest.service';
import { ErrorService } from '../services/error.service';
import { NavigationService } from '../services/navigation.service';

/** Target of the link in the verification email: `/verify-email?uid=…&token=…`. */
@Component({
  selector: 'app-verify-email',
  imports: [],
  templateUrl: './verify-email.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './verify-email.component.scss'
})
export class VerifyEmailComponent implements OnInit {
  readonly INVALID_LINK: string = 'This link is invalid or has expired.';

  loading: boolean = true;
  success: boolean = false;
  message: string = '';

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly route = inject(ActivatedRoute);
  private readonly rest = inject(RestService);
  private readonly error = inject(ErrorService);
  readonly navService = inject(NavigationService);

  /** Confirms email address with uid + token from the link. */
  ngOnInit(): void {
    const uid = this.route.snapshot.queryParamMap.get('uid');
    const token = this.route.snapshot.queryParamMap.get('token');
    if (!uid || !token) {
      this.finish(false, this.INVALID_LINK);
      return;
    }

    this.rest.verifyEmail(uid, token).subscribe({
      next: (response) => this.finish(true, response.detail),
      error: (err) => this.finish(false, this.error.messageOf(err))
    });
  }

  private finish(success: boolean, message: string): void {
    this.loading = false;
    this.success = success;
    this.message = message;
    this.cdr.detectChanges();
  }
}
