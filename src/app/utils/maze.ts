/** Depth-first maze: returns the passages between neighbouring cells. */
export function carveMaze(cols: number, rows: number): Set<string> {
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

/** Key of the passage between two neighbouring cells, the same in both directions. */
export function passage(x: number, y: number, a: number, b: number): string {
    return x < a || y < b ? `${x},${y},${a},${b}` : `${a},${b},${x},${y}`;
}

function seededRandom(seed: number): () => number {
    return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
