import { Component, ChangeDetectionStrategy, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'footer',
  imports: [RouterLink],
  templateUrl: './footer.component.html',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class FooterComponent {
  private readonly authService = inject(AuthService);

  readonly year: number = new Date().getFullYear();
  /** Logged in, phones have the sections at the bottom: leave space for them. */
  readonly loggedIn = computed(() => !!this.authService.accessToken());

  /** Scrolls to top. */
  scrollTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
