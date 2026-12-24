import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { Subject } from 'rxjs';
import { SITE_URL, SeoLang, pageUrl } from '../seo/site-url';

export interface MetaTagsConfig {
  title: string;
  description: string;
  lang: SeoLang;
  /** Ruta sin idioma: `/post/x`, o vacío para la portada. */
  path: string;
  /** Idioma del original cuando esta página no tiene versión propia. */
  canonicalLang?: SeoLang;
  /** Idiomas en los que existe la página. */
  languages?: SeoLang[];
  noindex?: boolean;
  image?: string;
  imageWidth?: number;
  imageHeight?: number;
  type?: string;
  author?: string;
  publishedTime?: string;
  modifiedTime?: string;
  tags?: string[];
}

/** Imágenes propias para compartir: 1200×630, generadas con scripts/brand-images.cjs. */
export const shareImage = (name: string) =>
  ({ image: `${SITE_URL}/assets/share/${name}.jpg`, imageWidth: 1200, imageHeight: 630 });

const ROBOTS_INDEX = 'index, follow, max-image-preview:large, max-snippet:-1';
const ROBOTS_NOINDEX = 'noindex, follow';

/** Etiquetas que solo valen para la página que las puso. */
const PAGE_TAGS = [
  'property="article:published_time"',
  'property="article:modified_time"',
  'property="article:author"',
  'property="article:tag"',
  'property="og:image:width"',
  'property="og:image:height"',
  'name="keywords"'
];

@Injectable({
  providedIn: 'root'
})
export class MetaTagsService {
  private meta = inject(Meta);
  private titleService = inject(Title);
  private document = inject(DOCUMENT);

  /** Ruta cuyos metadatos ya están puestos. Analytics la usa para no enviar el título anterior. */
  readyPathname: string | null = null;
  readonly ready$ = new Subject<string>();

  updateMetaTags(config: MetaTagsConfig): void {
    const canonicalLang = config.canonicalLang ?? config.lang;
    const canonical = pageUrl(canonicalLang, config.path);
    const { image, imageWidth, imageHeight } = config.image ? { ...config, image: config.image } : shareImage('hackeruna');

    this.clearPageTags();
    this.titleService.setTitle(config.title);
    this.document.documentElement.lang = config.lang;

    this.updateTag('description', config.description);
    this.updateTag('author', config.author || 'Juan Urquiza');
    this.updateTag('robots', config.noindex ? ROBOTS_NOINDEX : ROBOTS_INDEX);

    this.setLink('canonical', canonical);
    if (!config.noindex && canonicalLang === config.lang) {
      const languages = config.languages ?? ['es', 'en'];
      languages.forEach(lang => this.setLink('alternate', pageUrl(lang, config.path), lang));
      this.setLink('alternate', pageUrl('es', config.path), 'x-default');
    }

    this.updateTag('og:title', config.title, 'property');
    this.updateTag('og:description', config.description, 'property');
    this.updateTag('og:type', config.type || 'website', 'property');
    this.updateTag('og:site_name', 'Hackeruna', 'property');
    this.updateTag('og:url', canonical, 'property');
    this.updateTag('og:locale', config.lang === 'es' ? 'es_ES' : 'en_US', 'property');
    this.updateTag('og:locale:alternate', config.lang === 'es' ? 'en_US' : 'es_ES', 'property');
    this.updateTag('og:image', image, 'property');
    this.updateTag('og:image:alt', config.title, 'property');
    if (imageWidth && imageHeight) {
      this.updateTag('og:image:width', String(imageWidth), 'property');
      this.updateTag('og:image:height', String(imageHeight), 'property');
    }

    this.updateTag('twitter:card', 'summary_large_image');
    this.updateTag('twitter:site', '@hackeruna');
    this.updateTag('twitter:creator', '@hackeruna');
    this.updateTag('twitter:url', canonical);
    this.updateTag('twitter:title', config.title);
    this.updateTag('twitter:description', config.description);
    this.updateTag('twitter:image', image);

    if (config.type === 'article') {
      this.updateTag('article:published_time', config.publishedTime, 'property');
      this.updateTag('article:modified_time', config.modifiedTime, 'property');
      this.updateTag('article:author', config.author, 'property');
      this.updateTag('keywords', config.tags?.join(', '));
      config.tags?.forEach(tag => this.meta.addTag({ property: 'article:tag', content: tag }, true));
    }

    this.readyPathname = `/${config.lang}${config.path}`;
    this.ready$.next(this.readyPathname);
  }

  /** Quita lo que pertenece a la página que se abandona. */
  reset(): void {
    this.clearPageTags();
    this.updateTag('robots', ROBOTS_INDEX);
    this.readyPathname = null;
  }

  private clearPageTags(): void {
    PAGE_TAGS.forEach(selector => this.meta.getTags(selector).forEach(tag => tag.remove()));
    this.document.head
      .querySelectorAll('link[rel="canonical"], link[rel="alternate"][hreflang]')
      .forEach(link => link.remove());
  }

  private setLink(rel: string, href: string, hreflang?: string): void {
    const link = this.document.createElement('link');
    link.setAttribute('rel', rel);
    if (hreflang) link.setAttribute('hreflang', hreflang);
    link.setAttribute('href', href);
    this.document.head.appendChild(link);
  }

  private updateTag(name: string, content: string | undefined, attribute: 'name' | 'property' = 'name'): void {
    if (!content) return;
    this.meta.updateTag({ [attribute]: name, content });
  }
}
