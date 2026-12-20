import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { NavigationService } from '../services/navigation.service';
import { ProfileService } from '../services/profile.service';
import { BackgroundGlowComponent } from '../background-glow/background-glow.component';

@Component({
  selector: 'app-error-page',
  imports: [BackgroundGlowComponent],
  templateUrl: './error-page.component.html',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class ErrorPageComponent {
  private readonly profileService = inject(ProfileService);
  private readonly navService = inject(NavigationService);

  /** Back to main page if a profile is active, else landing page. */
  relocate() {
    if (this.profileService.profileSelected) {
      this.navService.dashboard();
    } else {
      this.navService.welcome();
    }
  }
}
