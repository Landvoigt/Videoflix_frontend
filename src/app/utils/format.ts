/** Django duration (`HH:MM:SS`, `D HH:MM:SS` or with fractions) as `1h 42m` / `42m` / `45s`. */
export function formatDuration(duration: string | null | undefined): string {
    if (!duration) return '';
    const [dayPart, timePart] = duration.includes(' ') ? duration.split(' ') : ['0', duration];
    const [h, m, s] = timePart.split(':').map((part) => Math.floor(Number(part)) || 0);
    const hours = Number(dayPart) * 24 + h;
    if (hours > 0) return m > 0 ? `${hours}h ${m}m` : `${hours}h`;
    if (m > 0) return `${m}m`;
    return `${s}s`;
}

/** Max resolution as `1080p` (empty while unknown). */
export function formatResolution(resolution: number | null | undefined): string {
    return resolution ? `${resolution}p` : '';
}

/** Django duration (`HH:MM:SS`, `D HH:MM:SS`, with fractions) in seconds (0 while unknown). */
export function durationSeconds(duration: string | null | undefined): number {
    if (!duration) return 0;
    const [dayPart, timePart] = duration.includes(' ') ? duration.split(' ') : ['0', duration];
    const [h, m, s] = timePart.split(':').map((part) => Number(part) || 0);
    return Number(dayPart) * 86400 + h * 3600 + m * 60 + s;
}
