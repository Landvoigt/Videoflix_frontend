import { ChangeDetectorRef, Component, ChangeDetectionStrategy, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-logo',
  imports: [CommonModule],
  templateUrl: './logo.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './logo.component.scss'
})
export class LogoComponent implements OnDestroy {
  letters: string[] = ['V', 'I', 'D', 'E', 'O', 'F', 'L', 'I', 'X'];
  isAnimating: boolean = false;
  isHovering: boolean = false;
  timeoutId?: ReturnType<typeof setTimeout>;

  private readonly cdr = inject(ChangeDetectorRef);

  /** Starts letter wave on hover (if not running). */
  startAnimation() {
    this.isHovering = true;
    if (!this.isAnimating) {
      this.isAnimating = true;
      this.runAnimation();
    }
  }

  /** Lets the current wave finish, then stops. */
  stopAnimation() {
    this.isHovering = false;
  }

  /** Restarts letter animation with staggered delays, repeats while hovering. */
  runAnimation() {
    const tspans = document.querySelectorAll<SVGTSpanElement>('tspan');
    tspans.forEach((tspan: SVGTSpanElement, index: number) => {
      tspan.style.animation = 'none';
      tspan.getBBox(); // reflow to restart animation
      tspan.style.animationDelay = `${index * 0.1}s`;
      tspan.style.animation = '';
      tspan.classList.add('animating');
    });

    const animationDuration = (this.letters.length * 0.1 + 1.9) * 1000;
    this.timeoutId = setTimeout(() => {
      this.isAnimating = false;
      this.cdr.detectChanges();
      if (this.isHovering) this.startAnimation();
    }, animationDuration);
  }

  ngOnDestroy() {
    clearTimeout(this.timeoutId);
  }
}
