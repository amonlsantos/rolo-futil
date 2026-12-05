import { PostStatus } from './post-status.enum';

export interface Category {
  id: string;
  name: string;
  /** Posts publicados nesta categoria. */
  postCount: number;
}

export interface Tag {
  id: string;
  name: string;
  /** Posts publicados com esta tag. */
  postCount: number;
}

export interface Author {
  id: string;
  name: string;
}

/** Espelha o PostDto do backend. */
export interface Post {
  id: string;
  title: string;
  content: string;
  status: PostStatus;
  category: Category;
  tags: Tag[];
  author: Author;
  readingTime: number | null;
  createdAt: string;
  updatedAt: string;
  /** Número do rolo (#N): dado na 1ª publicação e nunca muda. null se nunca publicado. */
  sequenceNumber: number | null;
  publishedAt: string | null;
  /** Pôster 780px (página) e 300px (card), servidos pelo blog em /media. null sem pôster. */
  posterUrl: string | null;
  posterThumbUrl: string | null;
  /** Origem no TMDB (só referência). */
  tmdbType: TmdbType | null;
  tmdbId: number | null;
  seasonNumber: number | null;
}

export type TmdbType = 'MOVIE' | 'TV';

/** O status não é enviado: criar sempre gera rascunho; publicar é uma ação separada. */
export interface CreatePostRequest {
  title: string;
  content: string;
  categoryId: string;
  tagIds: string[];
}

export interface UpdatePostRequest extends CreatePostRequest {
  id: string;
}
