import { Injectable, inject, signal } from '@angular/core';
import { ActivatedRouteSnapshot, NavigationEnd, NavigationStart, Router } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { take } from 'rxjs/operators';
import { MetaTagsService, shareImage } from '../services/meta-tags.service';
import { SchemaService } from '../services/schema.service';
import { SeoLang, splitUrl } from './site-url';

/** Metadatos de una página fija, declarados en `data.seo` de su ruta. */
export interface RouteSeo {
  /** Clave de los textos en `seo.*` de es.json y en.json. */
  key: string;
  /** El contenido solo existe en español: la versión /en apunta al original. */
  spanishOnly?: boolean;
  noindex?: boolean;
}

/** Páginas con imagen propia al compartirlas; el resto usa la de la marca. */
const SHARE: Record<string, Record<SeoLang, string>> = {
  about: { es: 'juan-urquiza', en: 'juan-urquiza' },
  book: { es: 'libro', en: 'libro' },
  services: { es: 'servicios', en: 'services' }
};

/**
 * Aplica los metadatos de las páginas fijas en cada navegación. Las páginas con
 * contenido de WordPress (artículo, categoría) los definen ellas mismas a partir de `page`.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private router = inject(Router);
  private transloco = inject(TranslocoService);
  private meta = inject(MetaTagsService);
  private schema = inject(SchemaService);

  private currentPathname: string | null = null;
  private readonly _page = signal<{ lang: SeoLang; path: string } | null>(null);

  /** Página actual; `null` mientras se navega a otra. */
  readonly page = this._page.asReadonly();

  init(): void {
    this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) this.onStart(event.url);
      if (event instanceof NavigationEnd) this.onEnd(event.urlAfterRedirects);
    });
  }

  private onStart(url: string): void {
    // Un ancla o un cambio de parámetros no es otra página: conserva sus etiquetas.
    if (splitUrl(url).pathname === this.currentPathname) return;
    this.currentPathname = null;
    this._page.set(null);
    this.meta.reset();
    this.schema.removeSchema();
  }

  private onEnd(url: string): void {
    const { pathname, lang, path } = splitUrl(url);
    if (pathname === this.currentPathname) return;
    this.currentPathname = pathname;
    this._page.set({ lang, path });

    const seo = this.routeSeo();
    if (!seo) return;

    this.transloco.load(lang).pipe(take(1)).subscribe(() => {
      if (this.currentPathname !== pathname) return;
      this.meta.updateMetaTags({
        title: this.transloco.translate(`seo.${seo.key}.title`, {}, lang),
        description: this.transloco.translate(`seo.${seo.key}.description`, {}, lang),
        lang,
        path,
        type: 'website',
        ...shareImage(SHARE[seo.key]?.[lang] ?? 'hackeruna'),
        noindex: seo.noindex,
        canonicalLang: seo.spanishOnly ? 'es' : undefined
      });
    });
  }

  private routeSeo(): RouteSeo | undefined {
    let route: ActivatedRouteSnapshot = this.router.routerState.snapshot.root;
    while (route.firstChild) route = route.firstChild;
    return route.data['seo'];
  }
}
