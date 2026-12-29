import { Component, computed, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { SeoService } from '../../core/seo/seo.service';
import { SITE_URL, pageUrl } from '../../core/seo/site-url';
import { GoogleAnalyticsService } from '../../core/services/google-analytics.service';
import { LanguageService } from '../../core/services/language.service';
import { SchemaService } from '../../core/services/schema.service';

/** Cada idioma de la web abre su propia edición y ofrece la otra. */
const EDITIONS = {
  es: { url: 'https://leanpub.com/programar-con-ia', title: ['Programar con IA,', 'Programar para la IA'] },
  en: { url: 'https://leanpub.com/build-with-ai', title: ['Build with AI,', 'Build for AI'] }
};

@Component({
  selector: 'app-book',
  imports: [RouterLink, TranslocoDirective],
  styles: `
    .otra{display:inline-flex;align-items:center;min-height:44px;text-decoration:underline;text-underline-offset:4px}
    .libro{width:min(380px,100%);aspect-ratio:3/4;background:#0A1216;color:#EAF1F2;padding:32px;display:flex;flex-direction:column;justify-content:space-between;margin-inline:auto}
    .libro span{color:#3AD0EF}
    .firma{display:flex;justify-content:space-between;align-items:end;font-weight:700}
  `,
  template: `
    <ng-container *transloco="let t">
      <section class="cian"><div class="w entrada-cian"><div class="g12 medio">
        <div class="c7 pila">
          <p class="sello">{{ t('label.book') }}</p>
          <h1 class="t0">{{ t('book.title') }}</h1>
          <p class="dek">{{ t('book.dek') }}</p>
          <a class="bt" [href]="editions[lang()].url" target="_blank" rel="noopener" (click)="analytics.trackBookClick('book')">{{ t('book.buy') }}</a>
          <a class="otra" [href]="editions[otherLang()].url" [attr.hreflang]="otherLang()" target="_blank" rel="noopener" (click)="analytics.trackBookClick('book_other_language')">{{ t('book.otherEdition') }}</a>
        </div>
        <div class="c5">
          <div class="libro" role="img" [attr.aria-label]="t('book.cover')">
            <p class="t1">{{ editions[lang()].title[0] }} <span>{{ editions[lang()].title[1] }}</span></p>
            <div class="firma">Juan Urquiza <svg width="54" height="84" viewBox="0 0 100 160" aria-hidden="true"><path d="M50 5a40 40 0 0 1 20 74.6L84 155H16l14-75.4A40 40 0 0 1 50 5z" fill="#3AD0EF" /></svg></div>
          </div>
        </div>
      </div></div></section>
      <section class="w sec"><div class="g12">
        <h2 class="c4 t1">{{ t('book.buildTitle') }}</h2>
        <ul class="c8 pasos">@for (item of t('book.build'); track item) { <li class="t2">{{ item }}</li> }</ul>
      </div></section>
      <section class="fondo2"><div class="w sec"><div class="g12 fin">
        <div class="c8 pila"><h2 class="t1">{{ t('book.whoTitle') }}</h2><p class="dek">{{ t('book.whoText') }}</p></div>
        <div class="c4"><a class="bt linea" [routerLink]="['/', lang(), 'portfolio', 'pulsai']">{{ t('book.whoCta') }}</a></div>
      </div></div></section>
    </ng-container>
  `
})
export class BookComponent {
  protected analytics = inject(GoogleAnalyticsService);
  protected lang = inject(LanguageService).currentLang;
  protected otherLang = computed(() => (this.lang() === 'es' ? 'en' : 'es'));
  protected editions = EDITIONS;

  constructor() {
    const seo = inject(SeoService);
    const schema = inject(SchemaService);
    effect(() => {
      const page = seo.page();
      if (!page) return;
      schema.addMultipleSchemas([
        {
          '@context': 'https://schema.org',
          '@type': 'Book',
          name: EDITIONS[page.lang].title.join(' '),
          author: { '@id': `${SITE_URL}/#person` },
          inLanguage: page.lang,
          url: pageUrl(page.lang, '/book'),
          sameAs: EDITIONS[page.lang].url,
          about: ['Inteligencia Artificial', 'Model Context Protocol', 'Desarrollo de Software']
        },
        schema.pageBreadcrumbs(page.lang, [{ es: 'Libro', en: 'Book', path: '/book' }])
      ]);
    });
  }
}
