import { TmdbType } from './post.model';

/** previewUrl aponta para o TMDB e só serve para pré-visualizar; o pôster salvo fica no blog. */
export interface TmdbSearchResult {
  tmdbId: number;
  type: TmdbType;
  title: string;
  originalTitle: string;
  year: number | null;
  posterPath: string | null;
  previewUrl: string | null;
}

export interface TmdbSeason {
  seasonNumber: number;
  name: string;
  year: number | null;
  posterPath: string | null;
  previewUrl: string | null;
}

export interface TmdbShowSeasons {
  tmdbId: number;
  name: string;
  posterPath: string | null;
  previewUrl: string | null;
  seasons: TmdbSeason[];
}

export interface TmdbPosterRequest {
  posterPath: string;
  tmdbType: TmdbType;
  tmdbId: number;
  seasonNumber?: number | null;
}
