import { AfterViewInit, Component, ChangeDetectionStrategy, ElementRef, HostListener, Input, OnDestroy, ViewChild, effect, inject, signal, untracked } from '@angular/core';
import { NavigationService } from '../services/navigation.service';
import { TilePreviewService } from '../services/tile-preview.service';
import { VideoService } from '../services/video.service';
import { VolumeService } from '../services/volume.service';
import { SettingsService } from '../services/settings.service';
import { formatResolution } from '../utils/format';
import { HeroPlayer } from './hero-player';

import * as Interfaces from '../interfaces';

/** Big preview at the top of the dashboard: a film with title, description and buttons over the running video. */
@Component({
  selector: 'app-hero',
  imports: [],
  templateUrl: './hero.component.html',
  styleUrl: './hero.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class HeroComponent implements AfterViewInit, OnDestroy {
  @Input({ required: true }) video!: Interfaces.Video;
  @ViewChild('videoElement') videoElement!: ElementRef<HTMLVideoElement>;

  readonly formatResolution = formatResolution;
  readonly player = signal<HeroPlayer | null>(null);

  readonly videoService = inject(VideoService);
  private readonly nav = inject(NavigationService);
  private readonly tilePreview = inject(TilePreviewService);
  private readonly volume = inject(VolumeService);
  private readonly settings = inject(SettingsService);

  constructor() {
    // a tile preview takes over the sound
    effect(() => {
      if (this.tilePreview.video()) untracked(() => this.player()?.fadeOutSound());
    });
  }

  ngAfterViewInit(): void {
    const mode = this.settings.heroPreview();
    if (mode === 'off') return; // only the picture
    this.player.set(new HeroPlayer(this.videoElement.nativeElement, this.video.hls_url, this.volume.level, mode === 'muted'));
  }

  /** Other tab: the preview pauses. It goes on while the page is scrolled. */
  @HostListener('document:visibilitychange')
  onVisibilityChange(): void {
    this.player()?.setVisible(!document.hidden);
  }

  play(): void {
    this.nav.watch(this.video.key);
  }

  ngOnDestroy(): void {
    this.player()?.dispose();
    this.player.set(null);
  }
}
