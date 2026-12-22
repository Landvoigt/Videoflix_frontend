import { ChangeDetectorRef, Component, OnDestroy, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { AlertService } from '../services/alert.service';

import * as Interfaces from '../interfaces';

@Component({
  selector: 'app-alert-box',
  imports: [CommonModule],
  templateUrl: './alert-box.component.html',
  styleUrl: './alert-box.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class AlertBoxComponent implements OnInit, OnDestroy {
  message: string = '';
  type: Interfaces.Alert['type'] = 'info';
  action?: Interfaces.AlertAction;

  private alertSub?: Subscription;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly alert = inject(AlertService);

  /** Shows incoming alerts; service clears them. */
  ngOnInit(): void {
    this.alertSub = this.alert.getAlert().subscribe((alert: Interfaces.Alert | null) => {
      this.message = alert?.message ?? '';
      this.type = alert?.type ?? 'info';
      this.action = alert?.action;
      this.cdr.detectChanges();
    });
  }

  /** Hides alert. */
  close() {
    this.alert.clearAlert();
  }

  /** Runs the action of the alert (e.g. undo) and hides it. */
  runAction() {
    const action = this.action;
    this.close();
    action?.run();
  }

  /** Stops alert listener. */
  ngOnDestroy(): void {
    this.alertSub?.unsubscribe();
  }
}
