import { fade } from './fade';

describe('fade', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('moves in steps and reports the end once', () => {
        const values: number[] = [];
        const done = vi.fn();
        fade(1, 0, 4, 100, (value) => values.push(value), done);
        vi.advanceTimersByTime(1000);
        expect(values).toEqual([0.75, 0.5, 0.25, 0]);
        expect(done).toHaveBeenCalledTimes(1);
    });

    it('can be stopped', () => {
        const apply = vi.fn();
        const stop = fade(0, 1, 4, 100, apply);
        vi.advanceTimersByTime(100);
        stop();
        vi.advanceTimersByTime(1000);
        expect(apply).toHaveBeenCalledTimes(1);
    });
});
