import { AfterViewInit, Component, ChangeDetectionStrategy, ElementRef, HostListener, Input, OnChanges, ViewChild, signal } from '@angular/core';
import { VideoComponent } from '../video/video.component';
import { SeriesCardComponent } from '../series-card/series-card.component';

import * as Interfaces from '../interfaces';

/** Titled, horizontally scrolling row of video tiles and/or series cards with arrow buttons. */
@Component({
  selector: 'app-video-row',
  imports: [VideoComponent, SeriesCardComponent],
  templateUrl: './video-row.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './video-row.component.scss'
})
export class VideoRowComponent implements AfterViewInit, OnChanges {
  @Input({ required: true }) title!: string;
  @Input() videos: Interfaces.Video[] = [];
  @Input() series: Interfaces.Series[] = [];

  @ViewChild('track', { static: true }) track!: ElementRef<HTMLElement>;

  readonly canScrollLeft = signal(false);
  readonly canScrollRight = signal(false);

  ngAfterViewInit(): void {
    // after the tiles are rendered
    setTimeout(() => this.updateArrows());
  }

  ngOnChanges(): void {
    setTimeout(() => this.updateArrows());
  }

  /** Scrolls by most of the visible width. */
  scroll(direction: 1 | -1): void {
    const track = this.track.nativeElement;
    track.scrollBy({ left: direction * track.clientWidth * 0.85, behavior: 'smooth' });
  }

  /** Shows arrows only where there is more to see. */
  @HostListener('window:resize')
  updateArrows(): void {
    const track = this.track?.nativeElement;
    if (!track) return;
    this.canScrollLeft.set(track.scrollLeft > 4);
    this.canScrollRight.set(track.scrollLeft + track.clientWidth < track.scrollWidth - 4);
  }
}
