import { Component, ChangeDetectionStrategy } from '@angular/core';

/**
 * Goes right below a big picture (dashboard, series page) in front of an `app-maze-background`:
 * behind the content that follows (z -1, after the maze), so it never covers text.
 */
@Component({
  selector: 'app-maze-transition',
  templateUrl: './maze-transition.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  host: { class: 'relative -z-1 block h-0', 'aria-hidden': 'true' }
})
export class MazeTransitionComponent { }
