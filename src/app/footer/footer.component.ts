import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { NavigationService } from '../services/navigation.service';

@Component({
  selector: 'footer',
  imports: [],
  templateUrl: './footer.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './footer.component.scss'
})
export class FooterComponent {
  readonly navService = inject(NavigationService);

  /** Scrolls to top. */
  scrollTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
