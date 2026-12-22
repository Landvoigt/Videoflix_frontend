import { Injectable, inject, signal } from '@angular/core';
import { NavigationStart, Router } from '@angular/router';
import { filter } from 'rxjs';

import { SettingsService } from './settings.service';

import * as Interfaces from '../interfaces';

/** Position of the hovered tile on screen. */
export interface TileAnchor {
  top: number;
  left: number;
  width: number;
  height: number;
}

/**
 * Hover preview of video tiles: one floating card for the whole app, so it is never clipped
 * by scrolling rows. Opens after a short delay, closes with a grace period so the pointer
 * can move from the tile onto the card.
 */
@Injectable({
  providedIn: 'root'
})
export class TilePreviewService {
  /** Hover time before the preview opens (ms). */
  readonly OPEN_DELAY: number = 450;
  /** Time to move the pointer from tile to card before it closes (ms). */
  readonly CLOSE_DELAY: number = 120;

  readonly video = signal<Interfaces.Video | null>(null);
  readonly anchor = signal<TileAnchor | null>(null);

  private readonly settings = inject(SettingsService);
  private openTimeout?: ReturnType<typeof setTimeout>;
  private closeTimeout?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(Router).events.pipe(filter((event) => event instanceof NavigationStart)).subscribe(() => this.close());
    // the card is positioned for the current scroll position; scrolling its own description keeps it open
    window.addEventListener('scroll', (event) => {
      if (!(event.target instanceof Element && event.target.closest('[data-tile-preview]'))) this.close();
    }, { passive: true, capture: true });
    window.addEventListener('resize', () => this.close(), { passive: true });
  }

  /** Pointer entered a tile: open its preview after `OPEN_DELAY`. */
  enterTile(video: Interfaces.Video, element: HTMLElement): void {
    if (window.matchMedia('(hover: none)').matches) return; // touch: tiles open the player directly
    if (this.settings.tilePreview() === 'off') return;
    this.cancelClose();
    clearTimeout(this.openTimeout);
    this.openTimeout = setTimeout(() => {
      if (!element.isConnected) return; // gone meanwhile, e.g. while typing a search
      const rect = element.getBoundingClientRect();
      this.anchor.set({ top: rect.top, left: rect.left, width: rect.width, height: rect.height });
      this.video.set(video);
    }, this.OPEN_DELAY);
  }

  /** Pointer left a tile: cancel a pending open, close the card unless the pointer reaches it. */
  leaveTile(): void {
    clearTimeout(this.openTimeout);
    this.scheduleClose();
  }

  /** Pointer is on the card. */
  enterCard(): void {
    this.cancelClose();
  }

  /** Pointer left the card. */
  leaveCard(): void {
    this.scheduleClose();
  }

  /** Closes the preview now. */
  close(): void {
    clearTimeout(this.openTimeout);
    this.cancelClose();
    if (this.video()) {
      this.video.set(null);
      this.anchor.set(null);
    }
  }

  private scheduleClose(): void {
    this.cancelClose();
    this.closeTimeout = setTimeout(() => this.close(), this.CLOSE_DELAY);
  }

  private cancelClose(): void {
    clearTimeout(this.closeTimeout);
  }
}
