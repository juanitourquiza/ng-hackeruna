import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, ActivatedRouteSnapshot, RouterStateSnapshot, convertToParamMap, provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { BehaviorSubject, Observable, firstValueFrom, of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MagazineService } from '../../core/content/magazine.service';
import { SeoService } from '../../core/seo/seo.service';
import { LanguageService } from '../../core/services/language.service';
import { WordpressApiService } from '../../core/services/wordpress-api.service';
import { Article, ArticleResult, articleResolver } from './article.resolver';
import { PostDetailComponent } from './post-detail.component';
import es from '../../../assets/i18n/es.json';
import en from '../../../assets/i18n/en.json';

const POST = {
  id: 7, slug: 'git-2-98', date: '2026-12-22T09:00:00', modified: '2026-12-22T10:00:00',
  title: { rendered: 'Git 2.98' }, excerpt: { rendered: '<p>Resumen</p>' },
  content: { rendered: '<h2>Preguntas frecuentes</h2><h3>¿Es gratis?</h3><p>Sí.</p>' },
  _embedded: { 'wp:term': [[{ id: 3, name: 'Git', slug: 'git' }]] }
};
const TRANSLATED = { title: 'Git 2.98 EN', excerpt: '<p>Summary</p>', content: '<p>Text</p>' };

const canonical = () => document.head.querySelector('link[rel="canonical"]')?.getAttribute('href');
const alternate = (lang: string) =>
  document.head.querySelector(`link[rel="alternate"][hreflang="${lang}"]`)?.getAttribute('href') ?? null;
const schemas = () => JSON.parse(document.getElementById('structured-data-schema')!.textContent!);

describe('Artículo', () => {
  type Lang = 'es' | 'en';
  const lang = signal<Lang>('es');
  const page = signal<{ lang: Lang; path: string } | null>(null);
  let data: BehaviorSubject<{ article?: ArticleResult }>;
  let api: Record<string, ReturnType<typeof vi.fn>>;

  const resolve = (language: Lang): Promise<ArticleResult> =>
    firstValueFrom(TestBed.runInInjectionContext(() => articleResolver(
      { paramMap: convertToParamMap({ slug: 'git-2-98' }) } as ActivatedRouteSnapshot,
      { url: `/${language}/post/git-2-98` } as RouterStateSnapshot)) as Observable<ArticleResult>);

  const show = async (language: Lang) => {
    const article = await resolve(language);
    lang.set(language);
    page.set({ lang: language, path: '/post/git-2-98' });
    data.next({ article });
  };

  const render = async (language: Lang) => {
    await show(language);
    const fixture = TestBed.createComponent(PostDetailComponent);
    await fixture.whenStable();
    return fixture;
  };

  beforeEach(() => {
    data = new BehaviorSubject<{ article?: ArticleResult }>({});
    api = {
      getPostBySlug: vi.fn(() => of(POST)),
      getTranslation: vi.fn(() => of(TRANSLATED)),
      getTranslationStatus: vi.fn(() => of({ available_languages: ['es', 'en'] })),
      countView: vi.fn(() => of({}))
    };
    TestBed.configureTestingModule({
      imports: [TranslocoTestingModule.forRoot({ langs: { es, en }, preloadLangs: true, translocoConfig: { availableLangs: ['es', 'en'], defaultLang: 'es' } })],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { data } },
        { provide: WordpressApiService, useValue: api },
        { provide: MagazineService, useValue: { list: () => of({ cards: [], total: 0, pages: 0 }), site: () => of({ mostRead: [] }), toCards: () => of([]) } },
        { provide: SeoService, useValue: { page } },
        { provide: LanguageService, useValue: { currentLang: lang } }
      ]
    });
  });
  afterEach(() => { document.head.innerHTML = ''; });

  it('en español es su propio canonical y enlaza la traducción', async () => {
    await render('es');
    expect(canonical()).toBe('https://hackeruna.com/es/post/git-2-98');
    expect(alternate('en')).toBe('https://hackeruna.com/en/post/git-2-98');
  });

  it('no anuncia una versión en inglés que no existe', async () => {
    api['getTranslationStatus'].mockReturnValue(of({ available_languages: ['es'] }));
    await render('es');
    expect(alternate('en')).toBeNull();
  });

  it('en inglés sin traducción muestra el original y lo declara canonical', async () => {
    api['getTranslation'].mockReturnValue(throwError(() => new Error('404')));
    const fixture = await render('en');
    expect(fixture.nativeElement.querySelector('h1').textContent).toBe('Git 2.98');
    expect(canonical()).toBe('https://hackeruna.com/es/post/git-2-98');
  });

  it('las migas incluyen la categoría y las URLs llevan idioma', async () => {
    await render('es');
    const crumbs = schemas().find((s: any) => s['@type'] === 'BreadcrumbList').itemListElement;
    expect(crumbs.map((c: any) => c.item)).toEqual([
      'https://hackeruna.com/es',
      'https://hackeruna.com/es/category/git',
      'https://hackeruna.com/es/post/git-2-98'
    ]);
  });

  it('las preguntas frecuentes visibles también van en los datos estructurados', async () => {
    const fixture = await render('es');
    expect(fixture.nativeElement.querySelector('details summary').textContent).toBe('¿Es gratis?');
    expect(schemas().some((s: any) => s['@type'] === 'FAQPage')).toBe(true);
  });

  it('al cambiar de idioma muestra la traducción sin contar otra vista', async () => {
    const fixture = await render('es');
    await show('en');
    await fixture.whenStable();
    expect((fixture.componentInstance.article() as Article).title).toBe('Git 2.98 EN');
    expect(document.title).toContain('Git 2.98 EN');
    expect(api['countView']).toHaveBeenCalledTimes(1);
  });

  it('un artículo inexistente no se indexa ni cuenta vistas', async () => {
    api['getPostBySlug'].mockReturnValue(of(undefined));
    const fixture = await render('es');
    expect(fixture.nativeElement.textContent).toContain(es.notFound.title);
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toContain('noindex');
    expect(api['countView']).not.toHaveBeenCalled();
  });

  it('un fallo de red no se confunde con un artículo inexistente', async () => {
    api['getPostBySlug'].mockReturnValue(throwError(() => new Error('sin red')));
    const fixture = await render('es');
    expect(fixture.nativeElement.textContent).toContain(es.notFound.failTitle);
  });
});
