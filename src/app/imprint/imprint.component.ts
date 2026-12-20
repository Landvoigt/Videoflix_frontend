import { Component, ChangeDetectionStrategy } from '@angular/core';
import { NavbarComponent } from '../navbar/navbar.component';
import { FooterComponent } from '../footer/footer.component';

@Component({
  selector: 'app-imprint',
  imports: [NavbarComponent, FooterComponent],
  templateUrl: './imprint.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './imprint.component.scss'
})
export class ImprintComponent {}
