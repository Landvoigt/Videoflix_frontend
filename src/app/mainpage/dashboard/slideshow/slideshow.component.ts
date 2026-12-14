import { ChangeDetectorRef, Component, ChangeDetectionStrategy, ElementRef, HostListener, Input, OnInit, Renderer2, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VideoComponent } from '../../../video/video.component';
import { VideoService } from '../../../services/video.service';

import * as Interfaces from '../../../interfaces';

@Component({
  selector: 'app-slideshow',
  imports: [CommonModule, VideoComponent],
  templateUrl: './slideshow.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './slideshow.component.scss'
})
export class SlideshowComponent implements OnInit {
  @Input() videoData: Interfaces.VideoData[] = [];
  @Input() animationClass: string = '';

  @ViewChild('slide') slide?: ElementRef<HTMLDivElement>;

  readonly VIDEO_WIDTH: number = 313;
  readonly MOBILE_BREAKPOINT: number = 768;

  thumbnails: string[] = [];
  loadedImages: number = 0;
  imagesLoaded: boolean = false;

  loading: boolean = false;
  hovering: boolean = false;

  showLeftArrow: boolean = false;
  showRightArrow: boolean = true;

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly renderer = inject(Renderer2);
  private readonly videoService = inject(VideoService);

  /** Duplicates thumbnails for the endless background loop. */
  ngOnInit(): void {
    const urls = this.videoService.getThumbnailUrls();
    this.thumbnails = [...urls, ...urls];
  }

  /** Starts loop animation once all thumbnails are loaded. */
  onImageLoad() {
    this.loadedImages++;
    if (this.loadedImages === this.thumbnails.length) {
      this.imagesLoaded = true;
    }
  }

  /** One scroll step: video width + half the screen. */
  private get scrollAmount(): number {
    return this.VIDEO_WIDTH + window.innerWidth * 0.5;
  }

  /** Scrolls one step left/right. */
  scroll(direction: 'left' | 'right'): void {
    const container = this.slide?.nativeElement;
    if (!container) return;

    const maxScrollLeft = container.scrollWidth - container.clientWidth;
    container.scrollLeft = direction === 'left'
      ? Math.max(container.scrollLeft - this.scrollAmount, 0)
      : Math.min(container.scrollLeft + this.scrollAmount, maxScrollLeft);
  }

  /** Snaps to nearest video on resize. */
  @HostListener('window:resize')
  onResize() {
    const container = this.slide?.nativeElement;
    if (this.hovering || !container) return;

    const videoIndex = Math.round(container.scrollLeft / this.scrollAmount);
    const maxScrollLeft = container.scrollWidth - container.clientWidth;
    container.scrollLeft = Math.min(videoIndex * this.scrollAmount, maxScrollLeft);

    this.checkScroll();
  }

  /** Shows arrows only where scrolling is possible. */
  checkScroll() {
    const container = this.slide?.nativeElement;
    if (!container) return;

    this.showLeftArrow = container.scrollLeft > 0;

    const maxScrollLeft = container.scrollWidth - container.clientWidth;
    const isAtEnd = container.scrollLeft + this.scrollAmount >= maxScrollLeft;

    this.showRightArrow = window.innerWidth > this.MOBILE_BREAKPOINT
      ? container.scrollWidth > container.scrollLeft + container.clientWidth
      : !isAtEnd;
    this.cdr.detectChanges();
  }

  /** Shifts hovered video into view if it touches the edge (desktop). */
  onElementHover(event: MouseEvent): void {
    this.hovering = true;
    const container = this.slide?.nativeElement;
    if (window.innerWidth <= this.MOBILE_BREAKPOINT || !container) return;

    const targetElement = event.currentTarget as HTMLElement;
    const rect = targetElement.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    let translateX = 0;

    if (rect.x <= containerRect.left + 30 && this.showLeftArrow) {
      translateX = (containerRect.left - rect.x) + 30;
    } else if ((rect.x + rect.width) >= containerRect.right - 50 && this.showRightArrow) {
      translateX = -((rect.x + rect.width) - containerRect.right + 30);
    }

    if (translateX !== 0) {
      this.renderer.addClass(targetElement, 'transition-slow');
      this.renderer.setStyle(targetElement, 'transform', `translateX(${translateX}px)`);
      this.renderer.setStyle(targetElement, 'z-index', '1000');
    }
  }

  /** Resets shifted video. */
  onElementLeave(event: MouseEvent): void {
    if (window.innerWidth > this.MOBILE_BREAKPOINT) {
      const targetElement = event.currentTarget as HTMLElement;
      this.renderer.removeClass(targetElement, 'transition-slow');
      this.renderer.removeStyle(targetElement, 'transform');
      this.renderer.removeStyle(targetElement, 'z-index');
    }
    this.hovering = false;
  }
}
