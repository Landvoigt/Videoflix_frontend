import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { VideoService } from '../services/video.service';

/** Shown instead of films: there are none yet, or they could not be loaded (with retry). */
@Component({
  selector: 'app-empty-catalog',
  imports: [],
  templateUrl: './empty-catalog.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './empty-catalog.component.scss'
})
export class EmptyCatalogComponent {
  readonly videoService = inject(VideoService);
}
