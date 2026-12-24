import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { WpApiResponse, WpCategory, WpPost } from '../models/wordpress.models';

export interface PostQuery {
  page?: number;
  perPage?: number;
  category?: number;
  author?: number;
  search?: string;
  year?: number;
  exclude?: number;
  /** Pide a WordPress lo más reciente en vez de usar la copia incluida en la página generada. */
  fresh?: boolean;
}

export interface TranslatedPost {
  title: string;
  content: string;
  excerpt: string;
}

export interface TranslationStatus {
  available_languages: string[];
}

/** Las listas no necesitan el cuerpo del artículo. */
const LIST_FIELDS = 'id,slug,date,title,excerpt,_links,_embedded';

@Injectable({ providedIn: 'root' })
export class WordpressApiService {
  private http = inject(HttpClient);
  private apiUrl = environment.wordpressApiUrl;
  private hackerunaUrl = this.apiUrl.replace('/wp/v2', '/hackeruna/v1');

  getPosts({ page = 1, perPage = 10, category, author, search, year, exclude, fresh }: PostQuery = {}): Observable<WpApiResponse<WpPost>> {
    let params = new HttpParams().set('page', page).set('per_page', perPage)
      .set('_embed', 'wp:featuredmedia,wp:term').set('_fields', LIST_FIELDS);
    if (category) params = params.set('categories', category);
    if (author) params = params.set('author', author);
    if (search) params = params.set('search', search);
    if (exclude) params = params.set('exclude', exclude);
    if (year) params = params.set('after', `${year - 1}-12-31T23:59:59`).set('before', `${year + 1}-01-01T00:00:00`);

    return this.http.get<WpPost[]>(`${this.apiUrl}/posts`, {
      params, observe: 'response', ...(fresh ? { transferCache: false } : {})
    }).pipe(
      map(response => ({
        data: response.body ?? [],
        total: Number(response.headers.get('X-WP-Total') ?? 0),
        totalPages: Number(response.headers.get('X-WP-TotalPages') ?? 0)
      }))
    );
  }

  getPostBySlug(slug: string): Observable<WpPost | undefined> {
    const params = new HttpParams().set('slug', slug).set('_embed', 'true');
    return this.http.get<WpPost[]>(`${this.apiUrl}/posts`, { params }).pipe(map(posts => posts[0]));
  }

  getCategories(): Observable<WpCategory[]> {
    const params = new HttpParams().set('per_page', 100).set('orderby', 'count').set('order', 'desc')
      .set('_fields', 'id,slug,name,count,description');
    return this.http.get<WpCategory[]>(`${this.apiUrl}/categories`, { params });
  }

  getCategoryById(id: number): Observable<WpCategory> {
    return this.http.get<WpCategory>(`${this.apiUrl}/categories/${id}`);
  }

  /** Por ID: la ruta por slug del plugin rechaza los que llevan punto o guion bajo. */
  getTranslation(postId: number): Observable<TranslatedPost> {
    return this.http.get<TranslatedPost>(`${this.hackerunaUrl}/post/${postId}/translate/en`);
  }

  getTranslationStatus(postId: number): Observable<TranslationStatus> {
    return this.http.get<TranslationStatus>(`${this.hackerunaUrl}/post/${postId}/translations`);
  }

  countView(postId: number): Observable<unknown> {
    return this.http.post(`${this.hackerunaUrl}/view/${postId}`, {});
  }
}
