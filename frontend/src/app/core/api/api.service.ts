import { DOCUMENT } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { InjectionToken, Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

type ApiSuccess<T> = {
  success: true;
  data: T;
};

type ApiFailure = {
  success: false;
  error: {
    message: string;
    details?: unknown;
  };
};

type ApiEnvelope<T> = ApiSuccess<T> | ApiFailure;

export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => {
    const origin = inject(DOCUMENT).location?.origin;
    return origin ? new URL('/api/v1', origin).href : '/api/v1';
  },
});

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly apiPrefix = inject(API_BASE_URL);

  get<TResponse>(path: string): Observable<TResponse> {
    return this.http
      .get<ApiEnvelope<TResponse>>(`${this.apiPrefix}${path}`, {
        withCredentials: true,
      })
      .pipe(map((response) => this.unwrap(response)));
  }

  getBlob(path: string): Observable<Blob> {
    return this.http.get(`${this.apiPrefix}${path}`, {
      responseType: 'blob',
      withCredentials: true,
    });
  }

  post<TRequest, TResponse>(
    path: string,
    body: TRequest,
    csrfToken: string,
  ): Observable<TResponse> {
    return this.http
      .post<ApiEnvelope<TResponse>>(`${this.apiPrefix}${path}`, body, {
        headers: new HttpHeaders({ 'X-CSRF-Token': csrfToken }),
        withCredentials: true,
      })
      .pipe(map((response) => this.unwrap(response)));
  }

  postPublic<TRequest, TResponse>(path: string, body: TRequest): Observable<TResponse> {
    return this.http
      .post<ApiEnvelope<TResponse>>(`${this.apiPrefix}${path}`, body, {
        withCredentials: true,
      })
      .pipe(map((response) => this.unwrap(response)));
  }

  postFormData<TResponse>(path: string, body: FormData, csrfToken: string): Observable<TResponse> {
    return this.http
      .post<ApiEnvelope<TResponse>>(`${this.apiPrefix}${path}`, body, {
        headers: new HttpHeaders({ 'X-CSRF-Token': csrfToken }),
        withCredentials: true,
      })
      .pipe(map((response) => this.unwrap(response)));
  }

  postFormDataPublic<TResponse>(path: string, body: FormData): Observable<TResponse> {
    return this.http
      .post<ApiEnvelope<TResponse>>(`${this.apiPrefix}${path}`, body, {
        withCredentials: true,
      })
      .pipe(map((response) => this.unwrap(response)));
  }

  patch<TRequest, TResponse>(
    path: string,
    body: TRequest,
    csrfToken: string,
  ): Observable<TResponse> {
    return this.http
      .patch<ApiEnvelope<TResponse>>(`${this.apiPrefix}${path}`, body, {
        headers: new HttpHeaders({ 'X-CSRF-Token': csrfToken }),
        withCredentials: true,
      })
      .pipe(map((response) => this.unwrap(response)));
  }

  put<TRequest, TResponse>(path: string, body: TRequest, csrfToken: string): Observable<TResponse> {
    return this.http
      .put<ApiEnvelope<TResponse>>(`${this.apiPrefix}${path}`, body, {
        headers: new HttpHeaders({ 'X-CSRF-Token': csrfToken }),
        withCredentials: true,
      })
      .pipe(map((response) => this.unwrap(response)));
  }

  delete<TResponse>(path: string, csrfToken: string): Observable<TResponse> {
    return this.http
      .delete<ApiEnvelope<TResponse>>(`${this.apiPrefix}${path}`, {
        headers: new HttpHeaders({ 'X-CSRF-Token': csrfToken }),
        withCredentials: true,
      })
      .pipe(map((response) => this.unwrap(response)));
  }

  private unwrap<TResponse>(response: ApiEnvelope<TResponse>): TResponse {
    if (!response.success) {
      throw new Error(response.error.message);
    }

    return response.data;
  }
}
