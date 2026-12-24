import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, convertToParamMap, provideRouter, ActivatedRoute } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { BehaviorSubject, Observable, firstValueFrom, of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MagazineService } from '../../core/content/magazine.service';
import { SeoService } from '../../core/seo/seo.service';
import { WordpressApiService } from '../../core/services/wordpress-api.service';
import { ListComponent } from './list.component';
import { ListData, ListResult, listResolver } from './list.resolver';
import es from '../../../assets/i18n/es.json';

const card = (id: number) => ({ id, slug: `a-${id}`, title: `Artículo ${id}`, excerpt: '', date: '2026-01-01T00:00:00' });

describe('Listas de noticias', () => {
  const page = signal({ lang: 'es' as const, path: '/category/angular' });
  let magazine: Record<string, ReturnType<typeof vi.fn>>;
  let categories: ReturnType<typeof vi.fn>;
  const data = new BehaviorSubject<{ list: ListResult }>({ list: 'missing' });

  const resolve = (url: string, params: Record<string, string> = {}): Promise<ListResult> =>
    firstValueFrom(TestBed.runInInjectionContext(() => {
      const result = listResolver({ paramMap: convertToParamMap(params) } as ActivatedRouteSnapshot, { url } as RouterStateSnapshot);
      return (typeof result === 'string' ? of(result) : result) as Observable<ListResult>;
    }));

  const render = async (list: ListResult) => {
    data.next({ list });
    const fixture = TestBed.createComponent(ListComponent);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(() => {
    categories = vi.fn(() => of([{ id: 29, slug: 'angular', name: 'Angular', count: 8, description: '' }]));
    magazine = {
      list: vi.fn(() => of({ cards: [card(1)], total: 13, pages: 2 })),
      year: vi.fn(() => of({ cards: [], total: 0, pages: 0 })),
      toCards: vi.fn(() => of([])),
      site: vi.fn(() => of({ years: [{ year: 2010, count: 69 }], mostRead: [] }))
    };
    TestBed.configureTestingModule({
      imports: [TranslocoTestingModule.forRoot({ langs: { es, en: es }, preloadLangs: true, translocoConfig: { availableLangs: ['es', 'en'], defaultLang: 'es' } })],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { data } },
        { provide: MagazineService, useValue: magazine },
        { provide: WordpressApiService, useValue: { getCategories: categories } },
        { provide: SeoService, useValue: { page } }
      ]
    });
  });
  afterEach(() => { document.head.innerHTML = ''; });

  it('/category/:slug filtra por esa categoría', async () => {
    await resolve('/es/category/angular', { slug: 'angular' });
    expect(magazine['list']).toHaveBeenCalledWith(expect.objectContaining({ category: 29 }), 'es');
  });

  it('una categoría, un año o un autor inexistentes no muestran otra lista', async () => {
    expect(await resolve('/es/category/nada', { slug: 'nada' })).toBe('missing');
    expect(await resolve('/es/archive/abc', { year: 'abc' })).toBe('missing');
    expect(await resolve('/es/archive/2009', { year: '2009' })).toBe('missing');
    expect(await resolve('/es/author/otro', { slug: 'otro' })).toBe('missing');
    expect(magazine['list']).not.toHaveBeenCalled();
  });

  it('distingue un fallo de carga de una lista inexistente', async () => {
    categories.mockReturnValue(throwError(() => new Error('sin red')));
    expect(await resolve('/es/archive')).toBe('error');
  });

  it('la categoría tiene título y canonical propios', async () => {
    const element = await render(await resolve('/es/category/angular', { slug: 'angular' }));
    expect(element.querySelector('h1')?.textContent).toBe('Angular');
    expect(document.title).toContain('Angular');
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://hackeruna.com/es/category/angular');
  });

  it('"Artículos anteriores" añade la página siguiente sin repetir', async () => {
    const element = await render((await resolve('/es/category/angular', { slug: 'angular' })) as ListData);
    magazine['list'].mockReturnValue(of({ cards: [card(1), card(2)], total: 13, pages: 2 }));
    element.querySelector<HTMLButtonElement>('section.cierre button')!.click();
    TestBed.tick();
    expect(element.querySelectorAll('article').length).toBe(2);
    expect(element.querySelector('section.cierre button')).toBeNull();
  });

  it('una lista inexistente no se indexa', async () => {
    await render('missing');
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toContain('noindex');
  });
});
