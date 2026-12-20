import { AfterViewInit, Component, ChangeDetectionStrategy, ElementRef, OnDestroy, ViewChild, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { VideoService } from '../services/video.service';

@Component({
  selector: 'app-loading-screen',
  imports: [],
  templateUrl: './loading-screen.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './loading-screen.component.scss'
})
export class LoadingScreenComponent implements AfterViewInit, OnDestroy {
  @ViewChild('loadingOverlay', { static: true }) loadingOverlay!: ElementRef<HTMLElement>;

  /** After this time the user is told that it takes longer (ms); the request itself gives up later. */
  readonly SLOW_AFTER: number = 8000;
  readonly slow = signal(false);

  private slowTimeout?: ReturnType<typeof setTimeout>;
  private hideLoadingTimeout?: ReturnType<typeof setTimeout>;
  private appLoadingSub?: Subscription;

  private readonly videoService = inject(VideoService);

  /** Shows/hides overlay with app loading state. */
  ngAfterViewInit() {
    this.appLoadingSub = this.videoService.appLoading$.subscribe(isLoading => {
      if (isLoading) {
        this.show();
      } else {
        this.hide();
      }
    });
  }

  private show() {
    clearTimeout(this.hideLoadingTimeout);
    this.loadingOverlay.nativeElement.classList.add('active');
    clearTimeout(this.slowTimeout);
    this.slowTimeout = setTimeout(() => this.slow.set(true), this.SLOW_AFTER);
  }

  private hide() {
    clearTimeout(this.slowTimeout);
    this.hideLoadingTimeout = setTimeout(() => {
      this.loadingOverlay.nativeElement.classList.remove('active');
      this.slow.set(false);
    }, 500);
  }

  ngOnDestroy() {
    this.appLoadingSub?.unsubscribe();
    clearTimeout(this.hideLoadingTimeout);
    clearTimeout(this.slowTimeout);
  }
}
