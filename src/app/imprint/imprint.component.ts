import { ChangeDetectorRef, Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { NavbarComponent } from '../navbar/navbar.component';
import { FooterComponent } from '../footer/footer.component';

@Component({
  selector: 'app-imprint',
  imports: [NavbarComponent, FooterComponent],
  templateUrl: './imprint.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './imprint.component.scss'
})
export class ImprintComponent {
  closeMenu: boolean = false;

  private readonly cdr = inject(ChangeDetectorRef);

  /** Pulses `closeMenu` so the navbar closes its menus. */
  closeUserMenu() {
    this.closeMenu = true;
    setTimeout(() => {
      this.closeMenu = false;
      this.cdr.detectChanges();
    }, 10);
  }
}
