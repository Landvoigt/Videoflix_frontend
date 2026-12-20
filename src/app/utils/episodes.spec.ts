import { Video } from '../interfaces/video.interface';
import { episodeAfter, episodeLabel } from './episodes';

const episode = (season: number, number: number) => ({ key: `s${season}e${number}`, series: 'dark', season_number: season, episode_number: number }) as Video;
const episodes = [episode(1, 1), episode(1, 2), episode(2, 1)];

describe('episodes', () => {
    it('finds the next episode, also in the next season', () => {
        expect(episodeAfter(episodes[0], episodes)?.key).toBe('s1e2');
        expect(episodeAfter(episodes[1], episodes)?.key).toBe('s2e1');
    });

    it('has none after the last or an unknown episode', () => {
        expect(episodeAfter(episodes[2], episodes)).toBeNull();
        expect(episodeAfter(episode(9, 9), episodes)).toBeNull();
    });

    it('labels episodes only', () => {
        expect(episodeLabel(episodes[2])).toBe('S2:E1');
        expect(episodeLabel({ ...episodes[0], series: null })).toBe('');
    });
});
