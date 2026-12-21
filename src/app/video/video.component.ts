import { Component, ChangeDetectionStrategy, ElementRef, Input, OnDestroy, inject } from '@angular/core';
import { NavigationService } from '../services/navigation.service';
import { TilePreviewService } from '../services/tile-preview.service';
import { episodeLabel } from '../utils/episodes';

import * as Interfaces from '../interfaces';

/** Video tile: 16:9 thumbnail with title. Hover opens the floating preview, click plays. */
@Component({
  selector: 'app-video',
  imports: [],
  templateUrl: './video.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './video.component.scss',
  host: { class: 'block' }
})
export class VideoComponent implements OnDestroy {
  @Input({ required: true }) video!: Interfaces.Video;

  readonly episodeLabel = episodeLabel;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly preview = inject(TilePreviewService);
  private readonly nav = inject(NavigationService);

  onEnter(): void {
    this.preview.enterTile(this.video, this.host.nativeElement);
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
