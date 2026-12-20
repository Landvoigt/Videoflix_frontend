import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-register-success',
  imports: [RouterLink],
  templateUrl: './register-success.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './register-success.component.scss'
})
export class RegisterSuccessComponent {}
