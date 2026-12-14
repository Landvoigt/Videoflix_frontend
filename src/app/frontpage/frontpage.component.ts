import { Component, ChangeDetectionStrategy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { take } from 'rxjs';
import { LogoComponent } from '../logo/logo.component';
import { AuthService } from '../services/auth.service';
import { NavigationService } from '../services/navigation.service';

@Component({
  selector: 'app-frontpage',
  imports: [CommonModule, LogoComponent],
  templateUrl: './frontpage.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './frontpage.component.scss'
})
export class FrontpageComponent implements OnInit {
  loading: boolean = true;
  loggedIn: boolean = false;

  private readonly authService = inject(AuthService);
  readonly navService = inject(NavigationService);

  /** Reads login state. */
  ngOnInit(): void {
    this.authService.isLoggedIn().pipe(take(1)).subscribe((isLoggedIn: boolean) => {
      this.loggedIn = isLoggedIn;
      this.loading = false;
    });
  }

  /** Logs out, stays on landing page. */
  logout() {
    this.loggedIn = false;
    this.authService.logout();
  }
}
