import { AfterViewInit, Component, ChangeDetectionStrategy, ElementRef, HostListener, Input, OnDestroy, ViewChild, effect, inject, signal, untracked } from '@angular/core';
import { NavigationService } from '../services/navigation.service';
import { TilePreviewService } from '../services/tile-preview.service';
import { VideoService } from '../services/video.service';
import { formatResolution } from '../utils/format';
import { HeroPlayer } from './hero-player';

import * as Interfaces from '../interfaces';

/** Big preview at the top of the dashboard: a film with title, description and buttons over the running video. */
@Component({
  selector: 'app-hero',
  imports: [],
  templateUrl: './hero.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './hero.component.scss'
})
export class HeroComponent implements AfterViewInit, OnDestroy {
  @Input({ required: true }) video!: Interfaces.Video;
  @ViewChild('videoElement') videoElement!: ElementRef<HTMLVideoElement>;

  readonly formatResolution = formatResolution;
  readonly player = signal<HeroPlayer | null>(null);

  private inView: boolean = true;
  private viewObserver?: IntersectionObserver;

  readonly videoService = inject(VideoService);
  private readonly nav = inject(NavigationService);
  private readonly tilePreview = inject(TilePreviewService);

  constructor() {
    // a tile preview takes over the sound
    effect(() => {
      if (this.tilePreview.video()) untracked(() => this.player()?.fadeOutSound());
    });
  }

  ngAfterViewInit(): void {
    const element = this.videoElement.nativeElement;
    this.viewObserver = new IntersectionObserver(([entry]) => {
      this.inView = entry.isIntersecting;
      this.updateVisibility();
    }, { threshold: 0.2 });
    this.viewObserver.observe(element);
    this.player.set(new HeroPlayer(element, this.video.hls_url));
  }

  /** Scrolled away or other tab: nobody sees the preview. */
  @HostListener('document:visibilitychange')
  updateVisibility(): void {
    this.player()?.setVisible(this.inView && !document.hidden);
  }

  play(): void {
    this.nav.watch(this.video.key);
  }

  ngOnDestroy(): void {
    this.viewObserver?.disconnect();
    this.player()?.dispose();
    this.player.set(null);
  }
}
