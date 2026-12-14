import { AfterViewInit, Component, ChangeDetectionStrategy, ElementRef, OnDestroy, ViewChild, inject } from '@angular/core';
import { Subscription } from 'rxjs';
import { NavigationService } from '../services/navigation.service';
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

  readonly MAX_LOADING_TIME: number = 10000;

  private loadingTimeout?: ReturnType<typeof setTimeout>;
  private hideLoadingTimeout?: ReturnType<typeof setTimeout>;
  private appLoadingSub?: Subscription;

  private readonly videoService = inject(VideoService);
  private readonly nav = inject(NavigationService);

  /** Shows/hides overlay with app loading state. */
  ngAfterViewInit() {
    this.appLoadingSub = this.videoService.appLoading$.subscribe(isLoading => {
      if (isLoading) {
        this.show();
        this.startLoadingTimeout();
      } else {
        this.hide();
        clearTimeout(this.loadingTimeout);
      }
    });
  }

  private show() {
    clearTimeout(this.hideLoadingTimeout);
    this.loadingOverlay.nativeElement.classList.add('active');
  }

  private hide() {
    this.hideLoadingTimeout = setTimeout(() => {
      this.loadingOverlay.nativeElement.classList.remove('active');
    }, 500);
  }

  /** Gives up after `MAX_LOADING_TIME`, opens error page. */
  private startLoadingTimeout() {
    clearTimeout(this.loadingTimeout);
    this.loadingTimeout = setTimeout(() => {
      this.nav.error({});
      this.videoService.setAppLoading(false);
    }, this.MAX_LOADING_TIME);
  }

  ngOnDestroy() {
    this.appLoadingSub?.unsubscribe();
    clearTimeout(this.hideLoadingTimeout);
    clearTimeout(this.loadingTimeout);
  }
}
