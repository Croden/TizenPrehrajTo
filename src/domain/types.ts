export interface Movie {
  id: number;
  title: string;
  orig: string;
  year: string;
  vote: number;
  runtime?: number;
  aliases?: string[];
  language?: string;
}

export interface TmdbResult {
  id: number;
  title?: string;
  name?: string;
  original_title?: string;
  original_language?: string;
  original_name?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string;
  backdrop_path?: string;
  media_type?: string;
  genre_ids?: number[];
  adult?: boolean;
  vote_average?: number;
  vote_count?: number;
}

export interface Video {
  title: string;
  href: string;
  rating: number;
  duration: number | null;
  bytes?: number;
}

export interface RowConfig {
  title: string;
  path: string;
  params: string;
  shuffle?: number;
  boxed?: boolean | string;
  theme?: string;
  snow?: boolean;
  wide?: boolean;
  personal?: boolean;
  recent?: TmdbResult[];
  priorityIds?: number[];
}

export interface WatchedFilm {
  id?: number;
  title: string;
  year: string | null;
}

export interface PersonalSelection {
  watched: WatchedFilm[];
  firstPage?: { results: TmdbResult[]; total_pages: number };
}

export interface Position {
  series?: { query: string; selected: import('./series').EpisodeRef; row: string };
  personal?: PersonalSelection;
  g: number;
  r: number;
  c: number;
  bases: number[];
  t: number;
}

export interface Choice {
  href: string;
  detail: string;
}

export interface Availability {
  query?: string;
  n: number;
  d: number;
  cz?: number;
  sub?: number;
  unknown?: boolean;
  skOnly?: boolean;
  low?: boolean;
  foreign?: boolean;
  kids?: Choice;
  adult?: Choice;
  runtime?: number;
  aliases?: string[];
  t: number;
}

export interface MovieDetail extends TmdbResult {
  alternative_titles?: { titles?: { title: string; iso_3166_1: string }[] };
  runtime?: number;
  genres?: { name: string }[];
  tagline?: string;
  overview?: string;
  credits?: { crew?: { job: string; name: string }[]; cast?: { name: string }[] };
}
