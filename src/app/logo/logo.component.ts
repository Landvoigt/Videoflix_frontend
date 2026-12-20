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

  /** Runs one wave, repeats it while hovering. */
  private runAnimation() {
    document.querySelectorAll<SVGTSpanElement>('tspan').forEach((letter, index) => this.animateLetter(letter, index));

    const duration = (this.letters.length * 0.1 + 1.9) * 1000;
    this.timeoutId = setTimeout(() => {
      this.isAnimating = false;
      this.cdr.detectChanges();
      if (this.isHovering) this.startAnimation();
    }, duration);
  }

  /** Restarts the animation of a letter, each one a bit later than the one before. */
  private animateLetter(letter: SVGTSpanElement, index: number) {
    letter.style.animation = 'none';
    letter.getBBox(); // reflow to restart animation
    letter.style.animationDelay = `${index * 0.1}s`;
    letter.style.animation = '';
    letter.classList.add('animating');
  }

  ngOnDestroy() {
    clearTimeout(this.timeoutId);
  }
}
