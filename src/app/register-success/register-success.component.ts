import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NavigationService } from '../services/navigation.service';
import { MazeBackgroundComponent } from '../maze-background/maze-background.component';

@Component({
  selector: 'app-register-success',
  imports: [RouterLink, MazeBackgroundComponent],
  templateUrl: './register-success.component.html',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class RegisterSuccessComponent {
  readonly navService = inject(NavigationService);
}
