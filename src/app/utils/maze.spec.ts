import { carveMaze, passage } from './maze';

/** Cells reachable from the top left corner through the passages. */
function reachable(cols: number, rows: number, open: Set<string>): number {
    const seen = new Set(['0,0']);
    const todo: [number, number][] = [[0, 0]];
    while (todo.length) {
        const [x, y] = todo.pop()!;
        for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
            if (a < 0 || b < 0 || a >= cols || b >= rows || seen.has(`${a},${b}`) || !open.has(passage(x, y, a, b))) continue;
            seen.add(`${a},${b}`);
            todo.push([a, b]);
        }
    }
    return seen.size;
}

describe('carveMaze', () => {
    it('connects every cell exactly once, like a real maze (no loops)', () => {
        const open = carveMaze(12, 8);
        expect(open.size).toBe(12 * 8 - 1);
        expect(reachable(12, 8, open)).toBe(12 * 8);
    });

    it('draws the same maze every time, so it does not change on resize or reload', () => {
        expect([...carveMaze(10, 6)]).toEqual([...carveMaze(10, 6)]);
    });

    it('names a passage the same from both sides', () => {
        expect(passage(3, 4, 3, 5)).toBe(passage(3, 5, 3, 4));
    });
});
