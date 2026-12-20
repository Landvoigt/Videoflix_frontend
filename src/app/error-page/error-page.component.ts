import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { NavigationService } from '../services/navigation.service';
import { ProfileService } from '../services/profile.service';

@Component({
  selector: 'app-error-page',
  imports: [],
  templateUrl: './error-page.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './error-page.component.scss'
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
