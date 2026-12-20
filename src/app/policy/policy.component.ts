import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NavbarComponent } from '../navbar/navbar.component';
import { FooterComponent } from '../footer/footer.component';

@Component({
  selector: 'app-policy',
  imports: [RouterLink, NavbarComponent, FooterComponent],
  templateUrl: './policy.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './policy.component.scss'
})
export class PolicyComponent {}
