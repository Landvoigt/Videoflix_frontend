import { Video } from '../interfaces/video.interface';

/** "S1:E3" */
export function episodeLabel(video: Video): string {
    return video.series ? `S${video.season_number}:E${video.episode_number}` : '';
}

/** The episode after this one, also across seasons (`episodes` in episode order); null after the last one. */
export function episodeAfter(current: Video, episodes: Video[]): Video | null {
    const index = episodes.findIndex((episode) => episode.key === current.key);
    return index < 0 ? null : episodes[index + 1] ?? null;
}
