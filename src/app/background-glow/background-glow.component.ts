import { Component, ChangeDetectionStrategy } from '@angular/core';

/** Blurred colour glow behind the pages without navbar (login, registration, profiles, …). */
@Component({
  selector: 'app-background-glow',
  imports: [],
  templateUrl: './background-glow.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  host: { class: 'contents' }
})
export class BackgroundGlowComponent { }
