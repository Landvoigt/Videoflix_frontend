import { Component, ChangeDetectionStrategy, DestroyRef, ElementRef, afterNextRender, inject, viewChild } from '@angular/core';

const CELL = 46;

/** Purple maze that drifts behind a page; add class `blurred` for a softer version. */
@Component({
  selector: 'app-maze-background',
  templateUrl: './maze-background.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './maze-background.component.scss',
  // behind the content of the page; the parent needs `isolate` (or another stacking context)
  host: { class: 'pointer-events-none absolute inset-0 -z-1 overflow-hidden' }
})
export class MazeBackgroundComponent {
  private readonly maze = viewChild.required<ElementRef<HTMLCanvasElement>>('maze');
  private readonly shine = viewChild.required<ElementRef<HTMLDivElement>>('shine');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      // redraw whenever the page gets bigger or smaller (window or content)
      const observer = new ResizeObserver(() => this.drawMaze());
      observer.observe(this.host);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  /** Draws a real maze (always the same one) as thin purple walls. */
  private drawMaze() {
    const canvas = this.maze().nativeElement;
    const context = canvas.getContext('2d');
    if (!context || !canvas.offsetWidth) return;
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    const cols = Math.ceil(canvas.width / CELL);
    const rows = Math.ceil(canvas.height / CELL);
    const open = carveMaze(cols, rows);

    // thinner (and a bit stronger) when blurred, so the blur does not make the walls look thick
    const blurred = this.host.classList.contains('blurred');
    context.strokeStyle = blurred ? 'rgba(170, 66, 240, 0.5)' : 'rgba(170, 66, 240, 0.35)';
    context.lineWidth = blurred ? 1 : 2;
    context.lineCap = 'round';
    context.beginPath();
    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < rows; y++) {
        if (!open.has(passage(x, y, x + 1, y))) wall(context, x + 1, y, x + 1, y + 1);
        if (!open.has(passage(x, y, x, y + 1))) wall(context, x, y + 1, x + 1, y + 1);
      }
    }
    context.stroke();
    this.shine().nativeElement.style.maskImage = `url(${canvas.toDataURL()})`;
  }
}

/** Depth-first maze: returns the passages between neighbouring cells. */
function carveMaze(cols: number, rows: number): Set<string> {
  const random = seededRandom(7);
  const seen = new Set(['0,0']);
  const open = new Set<string>();
  const stack: [number, number][] = [[0, 0]];
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const next = neighbours(x, y, cols, rows).filter(([a, b]) => !seen.has(`${a},${b}`));
    if (!next.length) {
      stack.pop();
      continue;
    }
    const [a, b] = next[Math.floor(random() * next.length)];
    seen.add(`${a},${b}`);
    open.add(passage(x, y, a, b));
    stack.push([a, b]);
  }
  return open;
}

function neighbours(x: number, y: number, cols: number, rows: number): [number, number][] {
  return ([[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as [number, number][])
    .filter(([a, b]) => a >= 0 && b >= 0 && a < cols && b < rows);
}

/** Same key for both directions. */
function passage(x: number, y: number, a: number, b: number): string {
  return x < a || y < b ? `${x},${y},${a},${b}` : `${a},${b},${x},${y}`;
}

function wall(context: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  context.moveTo(x1 * CELL, y1 * CELL);
  context.lineTo(x2 * CELL, y2 * CELL);
}

function seededRandom(seed: number): () => number {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
