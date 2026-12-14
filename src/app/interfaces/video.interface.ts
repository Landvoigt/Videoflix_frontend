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
