import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NavigationService } from '../services/navigation.service';
import { BackgroundGlowComponent } from '../background-glow/background-glow.component';

@Component({
  selector: 'app-register-success',
  imports: [RouterLink, BackgroundGlowComponent],
  templateUrl: './register-success.component.html',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class RegisterSuccessComponent {
  readonly navService = inject(NavigationService);
}
