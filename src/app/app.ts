import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AlertBoxComponent } from './alert-box/alert-box.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, AlertBoxComponent],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './app.scss'
})
export class App {

}
