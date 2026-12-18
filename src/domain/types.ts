export interface Movie {
  id: number;
  title: string;
  orig: string;
  year: string;
  vote: number;
}

export interface TmdbResult {
  id: number;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string;
  backdrop_path?: string;
  media_type?: string;
  vote_average?: number;
  vote_count?: number;
}

export interface Video {
  title: string;
  href: string;
  rating: number;
  duration: number | null;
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
}

export interface Position {
  g: number;
  r: number;
  c: number;
  bases: number[];
  t: number;
}

export interface Availability {
  n: number;
  d: number;
  t: number;
}

export interface MovieDetail extends TmdbResult {
  runtime?: number;
  genres?: { name: string }[];
  tagline?: string;
  overview?: string;
  credits?: { crew?: { job: string; name: string }[]; cast?: { name: string }[] };
}
