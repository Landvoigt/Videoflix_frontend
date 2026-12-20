import { signal } from '@angular/core';
import videojs from 'video.js';
import { fade } from '../utils/fade';

type Player = ReturnType<typeof videojs>;

/** The preview starts after this delay (ms). */
const START_DELAY = 2500;
/** It plays this long before fading out (ms). */
const PLAY_DURATION = 60000;
/** Pause between two runs (ms). */
const REPLAY_DELAY = 60000;
/** Volume at the start of a run, and after the user turned the sound on. */
const START_VOLUME = 0.4;

/** Plays the big preview on the dashboard: a minute with sound fading in, then a minute pause, and so on. */
export class HeroPlayer {
  /** Actual muted state of the player (mirrored from video.js, drives the mute icon). */
  readonly muted = signal(true);
  /** The video is running, the thumbnail can go. */
  readonly running = signal(false);

  private readonly player: Player;
  private mutedByUser: boolean = false;
  /** Somebody can see the preview (in view, tab in front). */
  private visible: boolean = true;
  /** Pausing between two runs. */
  private pausing: boolean = false;

  private nextStep?: ReturnType<typeof setTimeout>;
  private stopFade: () => void = () => { };
  private stopSoundFade: () => void = () => { };

  constructor(element: HTMLVideoElement, src: string) {
    this.player = videojs(element, {
      controls: false,
      preload: 'auto',
      muted: true,
      loop: true, // films shorter than PLAY_DURATION
      fill: true,
      disablePictureInPicture: true,
      sources: [{ src, type: 'application/x-mpegURL' }]
    });
    this.player.volume(0);
    this.mirrorState();
    this.player.ready(() => this.schedule(() => this.startRun(), START_DELAY));
  }

  /** Turns the sound on or off (the icon shows the state of the player, so toggle that). */
  toggleMute(): void {
    this.mutedByUser = !this.muted();
    this.player.muted(this.mutedByUser);
    if (!this.mutedByUser) this.player.volume(START_VOLUME);
  }

  /** Quickly fades the sound out (while a tile preview is open). */
  fadeOutSound(): void {
    this.stopSoundFade();
    this.stopSoundFade = fade(this.volume, 0, 10, 10, (volume) => this.player.volume(volume), () => this.player.muted(true));
  }

  /** Stops the preview while nobody can see it, goes on afterwards. */
  setVisible(visible: boolean): void {
    if (visible === this.visible) return;
    this.visible = visible;
    this.clearTimers();

    if (!visible) {
      this.player.pause();
    } else if (this.pausing) {
      this.scheduleNextRun();
    } else {
      this.startRun();
    }
  }

  dispose(): void {
    this.clearTimers();
    this.stopSoundFade();
    this.player.dispose();
  }

  private get volume(): number {
    return this.player.volume() ?? 0;
  }

  /** Follows every change, also from timers, the tile preview or the browser. */
  private mirrorState(): void {
    const mirrorMuted = () => this.muted.set(!!this.player.muted());
    this.player.ready(mirrorMuted);
    this.player.on('volumechange', mirrorMuted);
    this.player.on('playing', () => this.running.set(!this.pausing));
  }

  /** Plays for `PLAY_DURATION`. */
  private startRun(): void {
    this.pausing = false;
    if (!this.visible) return;
    this.playWhenLoaded();
    this.schedule(() => this.endRun(), PLAY_DURATION);
  }

  /** Fades to the thumbnail over 3 s, pauses, schedules the next run. */
  private endRun(): void {
    this.pausing = true;
    this.running.set(false);
    this.stopFade();
    this.stopFade = fade(this.volume, 0, 10, 300, (volume) => this.player.volume(volume), () => {
      this.player.pause();
      this.scheduleNextRun();
    });
  }

  /** Starts again from the beginning after `REPLAY_DELAY`. */
  private scheduleNextRun(): void {
    this.schedule(() => {
      this.player.currentTime(0);
      this.startRun();
    }, REPLAY_DELAY);
  }

  private playWhenLoaded(): void {
    if (!this.visible) return;
    if ((this.player.readyState() ?? 0) < 2) {
      this.player.one('canplay', () => this.playWhenLoaded());
    } else {
      this.play();
    }
  }

  /** Without a click on the page so far (e.g. after a reload) browsers only allow muted videos. */
  private play(): void {
    const soundAllowed = navigator.userActivation?.hasBeenActive ?? true;
    if (this.mutedByUser || !soundAllowed) {
      this.playMuted();
    } else {
      this.playWithSound();
    }
  }

  private async playWithSound(): Promise<void> {
    this.player.muted(false);
    this.player.volume(START_VOLUME);
    try {
      await this.player.play();
    } catch {
      if (this.visible && !this.player.isDisposed()) this.playMuted(); // sound blocked by the browser
      return;
    }
    if (this.player.isDisposed() || this.player.paused()) return; // left or stopped meanwhile
    this.stopFade();
    this.stopFade = fade(START_VOLUME, 1, 12, 1000, (volume) => this.player.volume(volume));
  }

  private playMuted(): void {
    this.player.muted(true);
    this.player.play()?.catch((error: unknown) => {
      if ((error as Error)?.name !== 'AbortError') console.warn('Preview could not be played', error);
    });
  }

  private schedule(step: () => void, delay: number): void {
    clearTimeout(this.nextStep);
    this.nextStep = setTimeout(step, delay);
  }

  private clearTimers(): void {
    clearTimeout(this.nextStep);
    this.stopFade();
  }
}
