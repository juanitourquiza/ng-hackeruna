import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { BehaviorSubject, NEVER, of, throwError } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageService } from '../../core/services/language.service';
import { WordpressApiService } from '../../core/services/wordpress-api.service';
import { SeoService } from '../../core/seo/seo.service';
import { PostDetailComponent } from './post-detail.component';
import es from '../../../assets/i18n/es.json';

const POST = {
  id: 7, slug: 'git-2-98', date: '2026-12-22T09:00:00', modified: '2026-12-22T10:00:00',
  title: { rendered: 'Git 2.98' }, excerpt: { rendered: '<p>Resumen</p>' }, content: { rendered: '<p>Texto</p>' },
  _embedded: { 'wp:term': [[{ id: 3, name: 'Git', slug: 'git' }]], author: [{ name: 'Juan Urquiza' }] }
};
const TRANSLATED = { title: 'Git 2.98 EN', excerpt: '<p>Summary</p>', content: '<p>Text</p>', slug: 'git-2-98' };

const canonical = () => document.head.querySelector('link[rel="canonical"]')?.getAttribute('href');
const alternate = (lang: string) =>
  document.head.querySelector(`link[rel="alternate"][hreflang="${lang}"]`)?.getAttribute('href') ?? null;
const schemas = () => JSON.parse(document.getElementById('structured-data-schema')!.textContent!);

describe('PostDetailComponent', () => {
  const lang = signal<'es' | 'en'>('es');
  const page = signal<{ lang: 'es' | 'en'; path: string } | null>(null);
  let api: Record<string, ReturnType<typeof vi.fn>>;
  let post: ReturnType<typeof vi.fn>;

  const render = async (language: 'es' | 'en') => {
    lang.set(language);
    page.set({ lang: language, path: '/post/git-2-98' });
    const fixture = TestBed.createComponent(PostDetailComponent);
    await fixture.whenStable();
    return fixture;
  };

  beforeEach(() => {
    api = {
      getPostBySlug: vi.fn(() => of(POST)),
      getMostReadPosts: vi.fn(() => of([])),
      getTranslatedPostBySlug: vi.fn(() => of(TRANSLATED)),
      getTranslationStatus: vi.fn(() => of({ available_languages: ['es', 'en'] }))
    };
    post = vi.fn(() => of({}));
    TestBed.configureTestingModule({
      imports: [TranslocoTestingModule.forRoot({ langs: { es, en: es }, preloadLangs: true, translocoConfig: { availableLangs: ['es', 'en'], defaultLang: 'es' } })],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { params: new BehaviorSubject({ slug: 'git-2-98' }) } },
        { provide: WordpressApiService, useValue: api },
        { provide: HttpClient, useValue: { post, get: () => NEVER } },
        { provide: SeoService, useValue: { page } },
        { provide: LanguageService, useValue: { currentLang: lang } }
      ]
    });
    TestBed.overrideComponent(PostDetailComponent, { set: { template: '', imports: [] } });
  });

  afterEach(() => { document.head.innerHTML = ''; });

  it('el artículo en español es su propio canonical y enlaza la traducción', async () => {
    await render('es');
    expect(canonical()).toBe('https://hackeruna.com/es/post/git-2-98');
    expect(alternate('en')).toBe('https://hackeruna.com/en/post/git-2-98');
  });

  it('no anuncia una versión en inglés que no existe', async () => {
    api['getTranslationStatus'].mockReturnValue(of({ available_languages: ['es'] }));
    await render('es');
    expect(alternate('en')).toBeNull();
  });

  it('en inglés sin traducción, el canonical es el original', async () => {
    api['getTranslatedPostBySlug'].mockReturnValue(throwError(() => new Error('404')));
    await render('en');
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

  it('al cambiar de idioma carga la traducción sin contar otra vista', async () => {
    const fixture = await render('es');
    lang.set('en');
    page.set({ lang: 'en', path: '/post/git-2-98' });
    await fixture.whenStable();
    expect(fixture.componentInstance.displayTitle()).toBe('Git 2.98 EN');
    expect(document.title).toContain('Git 2.98 EN');
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('un artículo inexistente muestra un error y no se indexa', async () => {
    api['getPostBySlug'].mockReturnValue(of(undefined));
    const fixture = await render('es');
    expect(fixture.componentInstance.error()).toBeTruthy();
    expect(fixture.componentInstance.loading()).toBe(false);
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toContain('noindex');
  });
});
