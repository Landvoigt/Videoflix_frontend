/** Film or episode as returned by `/api/videos/` (backend `VideoSerializer`). */
export interface Video {
  key: string;
  title: string;
  description: string;
  age_rating: number;
  release_year: number | null;
  categories: string[];
  series: string | null;
  season_number: number | null;
  episode_number: number | null;
  /** Django duration, e.g. `01:42:10` (or `null` until processed). */
  duration: string | null;
  max_resolution: number | null;
  /** Absolute, signed HLS master playlist URL. */
  hls_url: string;
  thumbnail_url: string | null;
  created_at: string;
}

/** Saved position of a profile in a video (`/profiles/<id>/progress/<key>/`). */
export interface WatchProgress {
  /** Seconds. */
  position: number;
  completed: boolean;
  updated_at: string;
}

/** Entry of `/profiles/<id>/continue-watching/` (unfinished film or next episode). */
export interface ContinueWatchingItem {
  video: Video;
  /** Seconds. */
  position: number;
  updated_at: string;
}

/** Series in `/api/series/` (backend `SeriesSerializer`). */
export interface Series {
  key: string;
  title: string;
  description: string;
  age_rating: number;
  release_year: number | null;
  categories: string[];
  thumbnail_url: string | null;
  season_count: number;
  episode_count: number;
  created_at: string;
}

/** Series with its available episodes in episode order (`/api/series/<key>/`). */
export interface SeriesDetail extends Series {
  episodes: Video[];
}

/** Category with at least one film or series the user may see (`/api/categories/`), in display order. */
export interface Category {
  key: string;
  name: string;
}
