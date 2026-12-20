import { Component, ChangeDetectionStrategy, EventEmitter, Input, Output } from '@angular/core';

/** Centered text where content is missing, optionally with a button. */
@Component({
  selector: 'app-empty-state',
  imports: [],
  templateUrl: './empty-state.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './empty-state.component.scss'
})
export class EmptyStateComponent {
  @Input({ required: true }) heading!: string;
  @Input() text: string = '';
  /** Label of the button; no button without it. */
  @Input() action: string = '';
  @Output() actionClick = new EventEmitter<void>();
}
