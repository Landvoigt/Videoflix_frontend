import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { NavigationService } from '../services/navigation.service';

@Component({
  selector: 'app-register-success',
  imports: [],
  templateUrl: './register-success.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './register-success.component.scss'
})
export class RegisterSuccessComponent {
  readonly navService = inject(NavigationService);
}
