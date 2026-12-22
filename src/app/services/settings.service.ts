import { Injectable, effect, inject, signal } from '@angular/core';
import { StorageService } from './storage.service';

/** How a preview plays: with sound, muted or not at all. */
export type PreviewMode = 'sound' | 'muted' | 'off';
const PREVIEW_MODES: PreviewMode[] = ['sound', 'muted', 'off'];

/** Settings of the app; saved in this browser, so they apply to all profiles on this device. */
@Injectable({
  providedIn: 'root'
})
export class SettingsService {
  private readonly storage = inject(StorageService);

  /** The next episode starts after a countdown. */
  readonly autoplayNext = signal(this.flag('autoplayNext', true));
  /** The big preview at the top of the dashboard. */
  readonly heroPreview = signal(this.mode('heroPreview', 'sound'));
  /** The small player when the pointer rests on a tile. */
  readonly tilePreview = signal(this.mode('tilePreview', 'muted'));
  /** The maze in the background drifts and shimmers. */
  readonly backgroundMotion = signal(this.flag('backgroundMotion', true));

  constructor() {
    // one class for the whole page, the animations turn themselves off with it
    effect(() => document.documentElement.classList.toggle('no-motion', !this.backgroundMotion()));
  }

  setAutoplayNext(on: boolean): void {
    this.autoplayNext.set(on);
    this.storage.set('autoplayNext', on ? 1 : 0);
  }

  setHeroPreview(mode: PreviewMode): void {
    this.heroPreview.set(mode);
    this.storage.set('heroPreview', PREVIEW_MODES.indexOf(mode));
  }

  setTilePreview(mode: PreviewMode): void {
    this.tilePreview.set(mode);
    this.storage.set('tilePreview', PREVIEW_MODES.indexOf(mode));
  }

  setBackgroundMotion(on: boolean): void {
    this.backgroundMotion.set(on);
    this.storage.set('backgroundMotion', on ? 1 : 0);
  }

  private flag(key: string, fallback: boolean): boolean {
    return this.storage.getNumber(key, fallback ? 1 : 0) === 1;
  }

  private mode(key: string, fallback: PreviewMode): PreviewMode {
    return PREVIEW_MODES[this.storage.getNumber(key, PREVIEW_MODES.indexOf(fallback))] ?? fallback;
  }
}
