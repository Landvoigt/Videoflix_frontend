/** Moves a value from `from` to `to` in equal steps (interval in ms). Returns a function that stops it early. */
export function fade(
    from: number, to: number, steps: number, interval: number,
    apply: (value: number) => void, done: () => void = () => { }
): () => void {
    let step = 0;
    const timer = setInterval(() => {
        step++;
        apply(from + (to - from) * step / steps);
        if (step < steps) return;
        clearInterval(timer);
        done();
    }, interval);
    return () => clearInterval(timer);
}
