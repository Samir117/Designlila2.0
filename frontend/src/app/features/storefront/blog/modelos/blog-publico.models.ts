export interface BlogResumenPublico {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  category: string | null;
  tags: string[];
  cover_image: string | null;
  cover_image_alt: string | null;
  published_at: string | null;
  author: string;
}

export interface BlogPublicoPaginado {
  items: BlogResumenPublico[];
  pagination: {
    page: number;
    per_page: number;
    total: number;
  };
}

export interface BlogArticuloPublico extends BlogResumenPublico {
  content: string;
  meta_title: string | null;
  meta_description: string | null;
  created_at: string;
  updated_at: string;
}
