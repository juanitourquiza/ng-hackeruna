import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { BehaviorSubject, of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WordpressApiService } from '../../core/services/wordpress-api.service';
import { SeoService } from '../../core/seo/seo.service';
import { HomeComponent } from './home.component';
import es from '../../../assets/i18n/es.json';

describe('HomeComponent por categoría', () => {
  const page = signal({ lang: 'es' as const, path: '/category/angular' });
  let api: Record<string, ReturnType<typeof vi.fn>>;

  const render = async (slug?: string) => {
    TestBed.configureTestingModule({
      imports: [TranslocoTestingModule.forRoot({ langs: { es, en: es }, preloadLangs: true, translocoConfig: { availableLangs: ['es', 'en'], defaultLang: 'es' } })],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: new BehaviorSubject(convertToParamMap(slug ? { slug } : {})) } },
        { provide: WordpressApiService, useValue: api },
        { provide: SeoService, useValue: { page } }
      ]
    });
    TestBed.overrideComponent(HomeComponent, { set: { template: '', imports: [] } });
    const fixture = TestBed.createComponent(HomeComponent);
    await fixture.whenStable();
    return fixture.componentInstance;
  };

  beforeEach(() => {
    api = {
      getPosts: vi.fn(() => of({ data: [], total: 0, totalPages: 0 })),
      getFeaturedPosts: vi.fn(() => of([])),
      getCategoryBySlug: vi.fn(() => of({ id: 29, slug: 'angular', name: 'Angular', description: '' }))
    };
  });

  afterEach(() => { document.head.innerHTML = ''; });

  it('/category/:slug filtra por esa categoría', async () => {
    await render('angular');
    expect(api['getPosts']).toHaveBeenCalledWith(1, 6, 29);
  });

  it('la categoría tiene título y canonical propios', async () => {
    await render('angular');
    expect(document.title).toContain('Angular');
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href'))
      .toBe('https://hackeruna.com/es/category/angular');
  });

  it('una categoría inexistente no muestra el home ni se indexa', async () => {
    api['getCategoryBySlug'].mockReturnValue(of(undefined));
    const home = await render('no-existe');
    expect(api['getPosts']).not.toHaveBeenCalled();
    expect(home.error()).toBeTruthy();
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toContain('noindex');
  });

  it('sin categoría carga todos los artículos', async () => {
    await render();
    expect(api['getPosts']).toHaveBeenCalledWith(1, 6, undefined);
  });
});
