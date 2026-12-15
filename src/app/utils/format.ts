/** Django duration (`HH:MM:SS`, `D HH:MM:SS`, with fractions) in seconds (0 while unknown). */
export function durationSeconds(duration: string | null | undefined): number {
    if (!duration) return 0;
    const [dayPart, timePart] = duration.includes(' ') ? duration.split(' ') : ['0', duration];
    const [h, m, s] = timePart.split(':').map((part) => Number(part) || 0);
    return Number(dayPart) * 86400 + h * 3600 + m * 60 + s;
}

/** Seconds as `1h 42min` / `42min` / `45sec`. */
export function formatSeconds(totalSeconds: number): string {
    const seconds = Math.max(0, Math.floor(totalSeconds));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}min` : `${hours}h`;
    if (minutes > 0) return `${minutes}min`;
    return `${seconds}sec`;
}

/** Django duration as `1h 42min` / `42min` / `45sec` (empty while unknown). */
export function formatDuration(duration: string | null | undefined): string {
    return duration ? formatSeconds(durationSeconds(duration)) : '';
}

/** Max resolution as `4K` / `8K` for UHD, else `1080p` (empty while unknown). */
export function formatResolution(resolution: number | null | undefined): string {
    if (!resolution) return '';
    if (resolution >= 4320) return '8K';
    if (resolution >= 2160) return '4K';
    return `${resolution}p`;
}
