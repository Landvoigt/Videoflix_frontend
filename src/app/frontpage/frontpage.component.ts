import { ChangeDetectorRef, Component, ChangeDetectionStrategy, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { LogoComponent } from '../logo/logo.component';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-frontpage',
  imports: [RouterLink, CommonModule, LogoComponent],
  templateUrl: './frontpage.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './frontpage.component.scss'
})
export class FrontpageComponent implements OnInit {
  loading: boolean = true;
  loggedIn: boolean = false;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly authService = inject(AuthService);

  /** Reads login state (restores session from refresh cookie). */
  ngOnInit(): void {
    this.authService.ensureSession().subscribe((isLoggedIn: boolean) => {
      this.loggedIn = isLoggedIn;
      this.loading = false;
      this.cdr.detectChanges();
    });
  }

  /** Logs out, stays on landing page. */
  logout() {
    this.loggedIn = false;
    this.authService.logout();
  }
}
