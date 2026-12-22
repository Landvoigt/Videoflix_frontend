import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NavbarComponent } from '../navbar/navbar.component';
import { FooterComponent } from '../footer/footer.component';
import { MazeBackgroundComponent } from '../maze-background/maze-background.component';

@Component({
  selector: 'app-policy',
  imports: [RouterLink, NavbarComponent, FooterComponent, MazeBackgroundComponent],
  templateUrl: './policy.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  // page and footer fill the screen together, without scrolling when the page is short
  host: { class: 'flex min-h-dvh flex-col' }
})
export class PolicyComponent {}
