export type EstadoArticuloBlog = 'borrador' | 'publicado' | 'programado';

export interface ArticuloBlogAdmin {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  category: string | null;
  tags: string[];
  cover_image: string | null;
  cover_image_alt: string | null;
  status: EstadoArticuloBlog;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  author: string;
}

export interface ArticuloBlogAdminDetalle extends ArticuloBlogAdmin {
  content: string;
  meta_title: string | null;
  meta_description: string | null;
}

export interface ArticulosBlogAdminPaginados {
  items: ArticuloBlogAdmin[];
  pagination: {
    page: number;
    per_page: number;
    total: number;
  };
}

export interface ArticuloBlogInput {
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  category: string | null;
  tags: string[];
  cover_image: string | null;
  cover_image_alt: string | null;
  meta_title: string | null;
  meta_description: string | null;
  status: EstadoArticuloBlog;
  published_at: string | null;
}
