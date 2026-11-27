import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../../../core/api/api-client.service';
import { AdminAuthService } from '../../admin/data-access/admin-auth.service';

export type BlogStatus = 'borrador' | 'publicado' | 'programado';

export interface BlogPost {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content?: string;
  category: string | null;
  tags: string[];
  cover_image: string | null;
  cover_image_alt: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
  status?: BlogStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  author: string;
}

export interface BlogPostDraft {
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
  status: BlogStatus;
  published_at: string | null;
}

export interface BlogPostListResponse {
  items: BlogPost[];
  pagination: {
    page: number;
    per_page: number;
    total: number;
  };
}

@Injectable({ providedIn: 'root' })
export class BlogApiService {
  private readonly api = inject(ApiClient);
  private readonly auth = inject(AdminAuthService);

  getPublicPosts(page = 1): Observable<BlogPostListResponse> {
    const query = new URLSearchParams({ page: String(page), per_page: '12' });
    return this.api.get<BlogPostListResponse>(`blog?${query}`);
  }

  getPublicPost(slug: string): Observable<BlogPost> {
    return this.api.get<BlogPost>(`blog/${encodeURIComponent(slug)}`);
  }

  getAdminPosts(page = 1, search = '', status = ''): Observable<BlogPostListResponse> {
    const query = new URLSearchParams({ page: String(page), per_page: '25' });
    if (search.trim()) query.set('search', search.trim());
    if (status) query.set('status', status);
    return this.api.get<BlogPostListResponse>(`admin/blog?${query}`);
  }

  getAdminPost(id: number): Observable<BlogPost> {
    return this.api.get<BlogPost>(`admin/blog/${id}`);
  }

  savePost(draft: BlogPostDraft, id?: number): Observable<BlogPost> {
    const token = this.auth.token();
    return id
      ? this.api.put<BlogPost, BlogPostDraft>(`admin/blog/${id}`, draft, token)
      : this.api.post<BlogPost, BlogPostDraft>('admin/blog', draft, token);
  }

  deletePost(id: number): Observable<{ deleted: boolean }> {
    return this.api.delete(`admin/blog/${id}`, this.auth.token());
  }
}
