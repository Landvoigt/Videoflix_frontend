import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NgTemplateOutlet } from '@angular/common';
import { NavbarComponent } from '../navbar/navbar.component';
import { FooterComponent } from '../footer/footer.component';
import { MazeBackgroundComponent } from '../maze-background/maze-background.component';
import { PreviewMode, SettingsService } from '../services/settings.service';
import { ProgressService } from '../services/progress.service';
import { ProfileService } from '../services/profile.service';
import { AlertService } from '../services/alert.service';
import { ErrorService } from '../services/error.service';

/** Settings of the app (this device) and the watch history of the selected profile. */
@Component({
  selector: 'app-settings',
  imports: [NgTemplateOutlet, NavbarComponent, FooterComponent, MazeBackgroundComponent],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  // page and footer fill the screen together, without scrolling when the page is short
  host: { class: 'flex min-h-dvh flex-col' }
})
export class SettingsComponent {
  readonly settings = inject(SettingsService);
  readonly profile = toSignal(inject(ProfileService).currentProfile$, { initialValue: null });
  private readonly progress = inject(ProgressService);
  private readonly alert = inject(AlertService);
  private readonly error = inject(ErrorService);

  readonly previewModes: { mode: PreviewMode; label: string }[] = [
    { mode: 'sound', label: 'With sound' },
    { mode: 'muted', label: 'Muted' },
    { mode: 'off', label: 'Off' },
  ];

  /** The history is about to be cleared: asks once more. */
  readonly confirmClear = signal(false);
  readonly clearing = signal(false);

  /** Forgets every saved position of the profile. */
  clearHistory(): void {
    this.clearing.set(true);
    this.progress.clearHistory().subscribe({
      next: () => {
        this.alert.showAlert('Your watch history has been cleared.', 'success');
        this.confirmClear.set(false);
        this.clearing.set(false);
      },
      error: (err) => {
        this.error.handleError(err);
        this.clearing.set(false);
      }
    });
  }
}
