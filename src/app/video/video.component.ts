import { Component, ChangeDetectionStrategy, ElementRef, Input, OnDestroy, ViewChild, inject } from '@angular/core';
import { NavigationService } from '../services/navigation.service';
import { TilePreviewService } from '../services/tile-preview.service';
import { episodeLabel } from '../utils/episodes';
import { formatDuration } from '../utils/format';

import * as Interfaces from '../interfaces';

/** Video tile: 16:9 thumbnail, title below. Hover opens the floating preview, click plays. */
@Component({
  selector: 'app-video',
  imports: [],
  templateUrl: './video.component.html',
  styleUrl: './video.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  host: { class: 'block min-w-0' }
})
export class VideoComponent implements OnDestroy {
  @Input({ required: true }) video!: Interfaces.Video;
  /** The picture: the preview opens over it. */
  @ViewChild('thumb', { static: true }) thumb!: ElementRef<HTMLElement>;

  readonly episodeLabel = episodeLabel;
  readonly formatDuration = formatDuration;

  private readonly preview = inject(TilePreviewService);
  private readonly nav = inject(NavigationService);

  onEnter(): void {
    this.preview.enterTile(this.video, this.thumb.nativeElement);
  }

  onLeave(): void {
    this.preview.leaveTile();
  }

  /** Opens the player. */
  play(): void {
    this.preview.close();
    this.nav.watch(this.video.key);
  }

  /** A tile that disappears (e.g. removed from the watchlist) must not leave its card behind. */
  ngOnDestroy(): void {
    if (this.preview.video()?.key === this.video.key) this.preview.close();
  }
}
