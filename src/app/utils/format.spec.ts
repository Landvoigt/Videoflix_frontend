import { durationSeconds, formatDuration, formatResolution, formatSeconds } from './format';

describe('format', () => {
    it('reads Django durations', () => {
        expect(durationSeconds('00:06:05')).toBe(365);
        expect(durationSeconds('1 02:00:00')).toBe(93600);
        expect(durationSeconds(null)).toBe(0);
    });

    it('formats durations as h / min / sec', () => {
        expect(formatDuration('00:06:05')).toBe('6min');
        expect(formatDuration('01:42:10')).toBe('1h 42min');
        expect(formatDuration('02:00:30')).toBe('2h');
        expect(formatDuration('00:00:45')).toBe('45sec');
        expect(formatDuration(null)).toBe('');
        expect(formatSeconds(1380)).toBe('23min');
    });

    it('names UHD resolutions', () => {
        expect(formatResolution(2160)).toBe('4K');
        expect(formatResolution(4320)).toBe('8K');
        expect(formatResolution(1080)).toBe('1080p');
        expect(formatResolution(null)).toBe('');
    });
});
