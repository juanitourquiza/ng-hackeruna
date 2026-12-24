import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { Router, NavigationEnd, NavigationStart } from '@angular/router';
import { splitUrl } from '../seo/site-url';
import { MetaTagsService } from './meta-tags.service';

/** Margen para que una página con datos remotos ponga su título antes de contar la visita. */
const TITLE_TIMEOUT_MS = 4000;

/** Google Analytics no admite datos personales: quita correos escritos en el buscador. */
const redactEmails = (text: string): string =>
  text.replace(/[^\s=&?\/]+(?:@|%40)[^\s&#]+/gi, '[email]');

declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
    dataLayer?: any[];
  }
}

@Injectable({
  providedIn: 'root'
})
export class GoogleAnalyticsService {
  private router = inject(Router);
  private meta = inject(MetaTagsService);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private pendingUrl: string | null = null;
  private pendingTimer?: ReturnType<typeof setTimeout>;
  private lastUrl: string | null = null;

  /**
   * Inicializar tracking de navegación
   * Llamar en AppComponent
   */
  init(): void {
    if (this.isBrowser) this.trackPageViews();
  }

  /**
   * Un page_view por navegación. Se envía cuando la página ya tiene su título,
   * no al terminar la navegación, porque los artículos lo reciben de WordPress.
   */
  private trackPageViews(): void {
    this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) this.flushPageView();
      if (event instanceof NavigationEnd) this.queuePageView(event.urlAfterRedirects);
    });
    this.meta.ready$.subscribe(pathname => {
      if (this.pendingUrl && splitUrl(this.pendingUrl).pathname === pathname) this.flushPageView();
    });
  }

  private queuePageView(url: string): void {
    const page = url.split('#')[0];
    if (page === this.lastUrl) return;

    this.pendingUrl = page;
    if (this.meta.readyPathname === splitUrl(page).pathname) {
      this.flushPageView();
    } else {
      this.pendingTimer = setTimeout(() => this.flushPageView(), TITLE_TIMEOUT_MS);
    }
  }

  private flushPageView(): void {
    clearTimeout(this.pendingTimer);
    if (!this.pendingUrl) return;

    const referrer = this.lastUrl ? this.absolute(this.lastUrl) : document.referrer;
    this.lastUrl = this.pendingUrl;
    this.pendingUrl = null;

    this.event('page_view', {
      page_title: document.title,
      page_location: this.absolute(this.lastUrl),
      ...(referrer ? { page_referrer: referrer } : {})
    });
  }

  private absolute(path: string): string {
    return redactEmails(window.location.origin + path);
  }

  /**
   * Trackear fuente de tráfico (referrer)
   */
  trackTrafficSource(): void {
    if (!this.isGtagAvailable()) return;
    
    const referrer = document.referrer;
    const urlParams = new URLSearchParams(window.location.search);
    
    // Detectar fuente
    let source = 'direct';
    let medium = 'none';
    
    if (referrer) {
      const referrerUrl = new URL(referrer);
      const referrerDomain = referrerUrl.hostname;
      
      // Detectar motores de búsqueda
      if (referrerDomain.includes('google')) {
        source = 'google';
        medium = 'organic';
      } else if (referrerDomain.includes('bing')) {
        source = 'bing';
        medium = 'organic';
      } else if (referrerDomain.includes('facebook')) {
        source = 'facebook';
        medium = 'social';
      } else if (referrerDomain.includes('twitter') || referrerDomain.includes('t.co')) {
        source = 'twitter';
        medium = 'social';
      } else if (referrerDomain.includes('linkedin')) {
        source = 'linkedin';
        medium = 'social';
      } else {
        source = referrerDomain;
        medium = 'referral';
      }
    }
    
    // Detectar UTM params
    const utmSource = urlParams.get('utm_source');
    const utmMedium = urlParams.get('utm_medium');
    const utmCampaign = urlParams.get('utm_campaign');
    
    if (utmSource) source = utmSource;
    if (utmMedium) medium = utmMedium;
    
    // Enviar evento
    this.event('traffic_source', {
      source: source,
      medium: medium,
      campaign: utmCampaign || '(not set)',
      referrer: referrer || '(direct)'
    });
  }

  /**
   * Enviar evento custom
   * Ejemplos:
   * - Click en botón compartir
   * - Envío de formulario
   * - Error de carga
   */
  event(
    eventName: string,
    params?: {
      category?: string;
      label?: string;
      value?: number;
      [key: string]: any;
    }
  ): void {
    if (this.isGtagAvailable()) {
      window.gtag!('event', eventName, params);
    }
  }

  /**
   * Rastrear compartir en redes sociales
   */
  trackShare(method: string, contentType: string, itemId: string): void {
    this.event('share', {
      method: method,
      content_type: contentType,
      item_id: itemId
    });
  }

  /**
   * Rastrear búsquedas
   */
  trackSearch(searchTerm: string, results: number): void {
    this.event('search', {
      search_term: redactEmails(searchTerm),
      results_count: results
    });
  }

  /**
   * Rastrear clicks en posts
   */
  trackPostClick(postId: number, postTitle: string): void {
    this.event('select_content', {
      content_type: 'post',
      item_id: postId.toString(),
      item_name: postTitle
    });
  }

  /**
   * Rastrear lectura de un artículo. No usa el nombre `scroll` porque GA4 ya
   * envía ese evento por su cuenta y se mezclarían los datos.
   */
  trackScrollDepth(percentage: number, itemId: string): void {
    this.event('scroll_depth', {
      percent_scrolled: percentage,
      item_id: itemId
    });
  }

  /**
   * Rastrear clic hacia un proyecto propio
   */
  trackProjectClick(project: string, destination: 'demo' | 'code' | 'case', location: string): void {
    this.event('project_click', { project_name: project, destination, location });
  }

  /**
   * Rastrear clic hacia el libro
   */
  trackBookClick(location: string): void {
    this.event('book_click', { location });
  }

  /**
   * Rastrear resultado del formulario de contacto
   */
  trackContactFormSubmit(success: boolean): void {
    this.event(success ? 'generate_lead' : 'contact_error', { form_name: 'contact' });
  }

  /**
   * Rastrear errores
   */
  trackError(errorMessage: string, errorLocation: string): void {
    this.event('exception', {
      description: errorMessage,
      fatal: false,
      location: errorLocation
    });
  }

  /**
   * Verificar si gtag está disponible
   */
  private isGtagAvailable(): boolean {
    return typeof window !== 'undefined' && 
           typeof window.gtag === 'function';
  }
}
