import { Component, ChangeDetectionStrategy, DestroyRef, ElementRef, afterNextRender, inject, viewChild } from '@angular/core';
import { carveMaze, passage } from '../utils/maze';

const CELL = 46;
/** The maze grows in steps of this many rows, so small changes of the page height keep it as it is. */
const ROW_STEP = 20;

/** Purple maze that drifts behind a page; add class `blurred` for a softer version. */
@Component({
  selector: 'app-maze-background',
  templateUrl: './maze-background.component.html',
  styleUrl: './maze-background.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  // behind the content of the page; the parent needs `isolate` (or another stacking context)
  host: { class: 'pointer-events-none absolute inset-0 -z-1 overflow-hidden' }
})
export class MazeBackgroundComponent {
  private readonly maze = viewChild.required<ElementRef<HTMLCanvasElement>>('maze');
  private readonly shine = viewChild.required<ElementRef<HTMLDivElement>>('shine');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Size of the maze drawn last (cells). */
  private drawn = { cols: 0, rows: 0 };

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      // redraw whenever the page gets bigger or smaller (window or content)
      const observer = new ResizeObserver(() => this.drawMaze());
      observer.observe(this.host);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  /**
   * Draws a real maze (always the same one for the same size) as thin purple walls. Only when the width
   * changes or the page grows past the drawn part: otherwise content that loads later would change the maze.
   */
  private drawMaze() {
    const canvas = this.maze().nativeElement;
    const area = canvas.parentElement!;
    const context = canvas.getContext('2d');
    if (!context || !area.offsetWidth) return;
    const cols = Math.ceil(area.offsetWidth / CELL);
    const rows = Math.max(this.drawn.rows, Math.ceil(area.offsetHeight / CELL / ROW_STEP) * ROW_STEP);
    if (cols === this.drawn.cols && rows === this.drawn.rows) return;
    this.drawn = { cols, rows };

    canvas.width = area.offsetWidth;
    canvas.height = rows * CELL;
    const shine = this.shine().nativeElement;
    canvas.style.height = shine.style.height = `${canvas.height}px`;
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
    shine.style.maskImage = `url(${canvas.toDataURL()})`;
  }
}

function wall(context: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  context.moveTo(x1 * CELL, y1 * CELL);
  context.lineTo(x2 * CELL, y2 * CELL);
}
