import { readFileSync } from 'node:fs';
import { HttpBackend, HttpErrorResponse, HttpEvent, HttpHeaders, HttpRequest, HttpResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';

interface Index {
  posts: Array<{ id: number; slug: string; date: string; categories: number[]; _embedded: { author?: Array<{ id: number }> } }>;
  categories: Array<{ id: number; slug: string; count: number }>;
  translated: string[];
}

const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
let cached: Index | undefined;

/** Contenido descargado por scripts/fetch-content.mjs. */
export const contentIndex = (): Index => (cached ??= read('.content/index.json') as Index);

/**
 * Responde las peticiones de la app con el contenido ya descargado, para no pedir a WordPress
 * lo mismo en cada una de las páginas. Lo desconocido falla: scripts/finish-build.mjs detecta
 * la página sin contenido y detiene la publicación.
 */
@Injectable()
export class ContentBackend implements HttpBackend {
  handle(request: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    const url = new URL(request.urlWithParams, 'http://localhost');
    const path = url.pathname.replace(/^\/wp-json/, '');
    try {
      const { body, headers } = this.respond(path, url.searchParams);
      return of(new HttpResponse({ body, headers: new HttpHeaders(headers), status: 200, url: request.url }));
    } catch (error) {
      return throwError(() => new HttpErrorResponse({ error, status: 404, url: request.url }));
    }
  }

  private respond(path: string, params: URLSearchParams): { body: unknown; headers?: Record<string, string> } {
    if (path.startsWith('/data/')) return { body: read(`public${path}`) };
    if (path === '/wp/v2/posts') return this.posts(params);
    if (path === '/wp/v2/categories') return { body: contentIndex().categories };

    const [, id, action] = /^\/hackeruna\/v1\/post\/(\d+)\/(translate\/en|translations)$/.exec(path) ?? [];
    const post = contentIndex().posts.find(item => item.id === Number(id));
    if (!post) throw new Error(`Sin contenido local para ${path}`);
    return {
      body: action === 'translations'
        ? { available_languages: contentIndex().translated.includes(post.slug) ? ['es', 'en'] : ['es'] }
        : read(`.content/en/${post.slug}.json`)
    };
  }

  private posts(params: URLSearchParams): { body: unknown; headers: Record<string, string> } {
    const number = (name: string) => Number(params.get(name) ?? 0);
    const slug = params.get('slug');
    if (slug) {
      const exists = contentIndex().posts.some(post => post.slug === slug);
      return { body: exists ? [read(`.content/posts/${slug}.json`)] : [], headers: {} };
    }
    const after = params.get('after');
    const before = params.get('before');
    const found = contentIndex().posts.filter(post =>
      (!number('categories') || post.categories.includes(number('categories')))
      && (!number('author') || post._embedded.author?.[0]?.id === number('author'))
      && post.id !== number('exclude')
      && (!after || post.date > after)
      && (!before || post.date < before));
    const perPage = number('per_page');
    const start = (number('page') - 1) * perPage;
    return {
      body: found.slice(start, start + perPage),
      headers: { 'X-WP-Total': String(found.length), 'X-WP-TotalPages': String(Math.ceil(found.length / perPage)) }
    };
  }
}
