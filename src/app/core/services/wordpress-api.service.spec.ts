import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WordpressApiService } from './wordpress-api.service';

describe('WordpressApiService', () => {
  let api: WordpressApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(WordpressApiService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('lee el total y las páginas de las cabeceras', () => {
    let total = 0;
    let pages = 0;
    api.getPosts({ perPage: 6 }).subscribe(result => { total = result.total; pages = result.totalPages; });
    http.expectOne(r => r.url.endsWith('/posts')).flush([], { headers: { 'X-WP-Total': '701', 'X-WP-TotalPages': '117' } });
    expect([total, pages]).toEqual([701, 117]);
  });

  it('las listas no descargan el cuerpo de cada artículo', () => {
    api.getPosts().subscribe();
    const { params } = http.expectOne(r => r.url.endsWith('/posts')).request;
    expect(params.get('_fields')).not.toContain('content');
  });

  it('un año abarca del 1 de enero al 31 de diciembre', () => {
    api.getPosts({ year: 2011 }).subscribe();
    const { params } = http.expectOne(r => r.url.endsWith('/posts')).request;
    expect(params.get('after')).toBe('2010-12-31T23:59:59');
    expect(params.get('before')).toBe('2012-01-01T00:00:00');
  });

  it('un slug sin artículo devuelve undefined', () => {
    let post: unknown = 'sin respuesta';
    api.getPostBySlug('no-existe').subscribe(result => (post = result));
    http.expectOne(r => r.params.get('slug') === 'no-existe').flush([]);
    expect(post).toBeUndefined();
  });
});
