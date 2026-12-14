import { ChangeDetectorRef, Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { NavbarComponent } from '../navbar/navbar.component';
import { FooterComponent } from '../footer/footer.component';
import { NavigationService } from '../services/navigation.service';

@Component({
  selector: 'app-policy',
  imports: [NavbarComponent, FooterComponent],
  templateUrl: './policy.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './policy.component.scss'
})
export class PolicyComponent {
  closeMenu: boolean = false;

  private readonly cdr = inject(ChangeDetectorRef);
  readonly navService = inject(NavigationService);

  /** Pulses `closeMenu` so the navbar closes its menus. */
  closeUserMenu() {
    this.closeMenu = true;
    setTimeout(() => {
      this.closeMenu = false;
      this.cdr.detectChanges();
    }, 10);
  }
}
