import { Injectable, inject } from '@angular/core';
import videojs from 'video.js';
import { StorageService } from './storage.service';

type Player = ReturnType<typeof videojs>;

/** Volume the user chose in the player. Applies to the whole app and survives reloads (per browser). */
@Injectable({
  providedIn: 'root'
})
export class VolumeService {
  private readonly LEVEL_KEY: string = 'volume';
  private readonly MUTED_KEY: string = 'muted';

  private readonly storage = inject(StorageService);

  /** 0 to 1, never 0: without sound is `muted`, so turning it on again is always audible. */
  get level(): number {
    const level = this.storage.getNumber(this.LEVEL_KEY, 1);
    return level > 0 && level <= 1 ? level : 1;
  }

  get muted(): boolean {
    return this.storage.getNumber(this.MUTED_KEY, 0) === 1;
  }

  /** Starts a player with the saved volume and remembers every change. */
  connect(player: Player): void {
    player.ready(() => {
      player.volume(this.level);
      player.muted(this.muted);
      player.on('volumechange', () => this.save(player.volume() ?? 1, !!player.muted()));
    });
  }

  private save(volume: number, muted: boolean): void {
    if (volume > 0) this.storage.set(this.LEVEL_KEY, volume);
    this.storage.set(this.MUTED_KEY, muted || volume === 0 ? 1 : 0);
  }
}
