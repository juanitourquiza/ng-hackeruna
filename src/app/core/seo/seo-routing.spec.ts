import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, Routes, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { routes } from '../../app.routes';
import { GoogleAnalyticsService } from '../services/google-analytics.service';
import { SeoService } from './seo.service';
import es from '../../../assets/i18n/es.json';
import en from '../../../assets/i18n/en.json';

@Component({ standalone: true, template: '' })
class StubPage {}

/** Rutas reales con páginas vacías: se prueban las rutas y los metadatos, no las vistas. */
function withStubs(source: Routes): Routes {
  return source.map(route => ({
    ...route,
    resolve: undefined,
    ...(route.loadComponent ? { loadComponent: () => StubPage } : {}),
    ...(route.children ? { children: withStubs(route.children) } : {})
  }));
}

const href = (selector: string) => document.head.querySelector(selector)?.getAttribute('href') ?? null;
const canonical = () => href('link[rel="canonical"]');
const alternate = (lang: string) => href(`link[rel="alternate"][hreflang="${lang}"]`);
const metaContent = (selector: string) =>
  document.head.querySelector(selector)?.getAttribute('content') ?? null;

describe('Rutas, metadatos y page_view', () => {
  let harness: RouterTestingHarness;
  let router: Router;
  let http: HttpTestingController;
  let gtag: ReturnType<typeof vi.fn>;

  const pageViews = () =>
    gtag.mock.calls.filter(call => call[0] === 'event' && call[1] === 'page_view').map(call => call[2]);

  const go = async (url: string) => {
    await harness.navigateByUrl(url);
    await harness.fixture.whenStable();
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { es, en },
          preloadLangs: true,
          translocoConfig: { availableLangs: ['es', 'en'], defaultLang: 'es' }
        })
      ],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter(withStubs(routes)),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    gtag = vi.fn();
    window.gtag = gtag as unknown as Window['gtag'];
    router = TestBed.inject(Router);
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(SeoService).init();
    TestBed.inject(GoogleAnalyticsService).init();
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => {
    delete window.gtag;
    document.head.innerHTML = '';
  });

  it('una URL antigua sin idioma llega a su página, no al home', async () => {
    await go('/contact');
    expect(router.url).toBe('/es/contact');
  });

  it('una ruta desconocida conserva su dirección: no se convierte en el home', async () => {
    await go('/ruta-que-no-existe');
    expect(router.url).toBe('/ruta-que-no-existe');
    await go('/es/ruta-que-no-existe');
    expect(router.url).toBe('/es/ruta-que-no-existe');
  });

  it('solo existen los casos de proyectos reales', async () => {
    await go('/es/portfolio/pulsai');
    expect(harness.routeDebugElement?.injector.get(ActivatedRoute).snapshot.routeConfig?.path).toBe('portfolio/:slug');
    await go('/es/portfolio/no-existe');
    expect(harness.routeDebugElement?.injector.get(ActivatedRoute).snapshot.routeConfig?.path).toBe('**');
  });

  it('cada página tiene su propio canonical, con idioma', async () => {
    await go('/es/about');
    expect(canonical()).toBe('https://hackeruna.com/es/about');
    await go('/en/contact');
    expect(canonical()).toBe('https://hackeruna.com/en/contact');
    expect(document.head.querySelectorAll('link[rel="canonical"]').length).toBe(1);
  });

  it('declara las versiones en español e inglés', async () => {
    await go('/en/about');
    expect(alternate('es')).toBe('https://hackeruna.com/es/about');
    expect(alternate('en')).toBe('https://hackeruna.com/en/about');
    expect(alternate('x-default')).toBe('https://hackeruna.com/es/about');
    expect(document.documentElement.lang).toBe('en');
  });

  it('las páginas legales, solo en español, apuntan al original', async () => {
    await go('/en/privacy');
    expect(canonical()).toBe('https://hackeruna.com/es/privacy');
    expect(alternate('en')).toBeNull();
  });

  it('contacto y búsqueda no repiten el título del home', async () => {
    await go('/es');
    const home = document.title;
    await go('/es/contact');
    const contact = document.title;
    await go('/es/search?q=angular');
    expect(new Set([home, contact, document.title]).size).toBe(3);
  });

  it('la búsqueda no se indexa y la página siguiente sí', async () => {
    await go('/es/search?q=angular');
    expect(metaContent('meta[name="robots"]')).toContain('noindex');
    await go('/es/about');
    expect(metaContent('meta[name="robots"]')).not.toContain('noindex');
  });

  it('?category=ID lleva a la URL de la categoría', async () => {
    const navigation = harness.navigateByUrl('/es?category=29');
    await vi.waitFor(() =>
      http.expectOne(r => r.url.endsWith('/categories/29')).flush({ id: 29, slug: 'angular', name: 'Angular' })
    );
    await navigation;
    await vi.waitFor(() => expect(router.url).toBe('/es/category/angular'));
  });

  it('envía un solo page_view por navegación, con URL y título correctos', async () => {
    await go('/es/about');
    await go('/es/contact');
    expect(pageViews().map(v => v.page_location)).toEqual([
      `${window.location.origin}/es/about`,
      `${window.location.origin}/es/contact`
    ]);
    expect(pageViews()[1].page_title).toBe(es.seo.contact.title);
    expect(pageViews()[1].page_referrer).toBe(`${window.location.origin}/es/about`);
  });

  it('un ancla dentro de la página no cuenta como otra visita', async () => {
    await go('/es/privacy');
    await go('/es/privacy#cookies');
    expect(pageViews().length).toBe(1);
    expect(canonical()).toBe('https://hackeruna.com/es/privacy');
  });

  it('no envía correos escritos en el buscador', async () => {
    await go('/es/search?q=persona@example.com');
    TestBed.inject(GoogleAnalyticsService).trackSearch('persona@example.com', 0);
    expect(JSON.stringify(gtag.mock.calls)).not.toMatch(/persona(@|%40)example/);
  });
});
