/** Minimum distance to the edge of the window (px). */
const MARGIN = 12;

function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(value, max));
}

/** Size and position of the hover preview: 1.5x the tile, centered on it, kept inside the window. */
export function previewBox(tile: { left: number; top: number; width: number; height: number }, view: { innerWidth: number; innerHeight: number }): { width: number; left: number; top: number } {
    const width = Math.min(clamp(tile.width * 1.5, 400, 550), view.innerWidth - 2 * MARGIN);
    const height = width * 9 / 16;
    return {
        width,
        left: clamp(tile.left + tile.width / 2 - width / 2, MARGIN, view.innerWidth - width - MARGIN),
        top: clamp(tile.top + tile.height / 2 - height / 2, MARGIN, view.innerHeight - height - MARGIN),
    };
}
