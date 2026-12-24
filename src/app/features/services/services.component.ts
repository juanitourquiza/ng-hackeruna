import { Component, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { SeoService } from '../../core/seo/seo.service';
import { SITE_URL, pageUrl } from '../../core/seo/site-url';
import { LanguageService } from '../../core/services/language.service';
import { SchemaService } from '../../core/services/schema.service';
import { CtaComponent } from '../../shared/components/cta.component';

interface ServiceText { name: string; text: string; detail: string; path: string; link: string; after: string }

@Component({
  selector: 'app-services',
  imports: [RouterLink, TranslocoDirective, CtaComponent],
  template: `
    <ng-container *transloco="let t">
      <section class="cian"><div class="w entrada-cian"><div class="g12 fin">
        <div class="c8 pila"><h1 class="t0">{{ t('services.title') }}</h1><p class="dek">{{ t('services.dek') }}</p></div>
        <div class="c4"><a class="bt" [routerLink]="['/', lang(), 'contact']" [queryParams]="{ topic: 'project' }">{{ t('services.cta') }}</a></div>
      </div></div></section>
      <section class="w sec">
        @for (item of t('services.items'); track item.path) {
          <article class="servicio sube"><div class="g12" style="row-gap: 14px">
            <h2 class="c5 t1">{{ item.name }}</h2>
            <div class="c7 pila" style="gap: 14px">
              <p style="font-size: 20px; max-width: 60ch">{{ item.text }}</p>
              <p class="gris" style="max-width: 60ch">{{ item.detail }}</p>
              <p>{{ t('services.example') }} <a class="enlace" [routerLink]="'/' + lang() + '/' + item.path">{{ item.link }}</a>{{ item.after }}</p>
            </div>
          </div></article>
        }
      </section>
      <section class="fondo2"><div class="w sec">
        <h2 class="t1" style="margin-bottom: 32px">{{ t('services.howTitle') }}</h2>
        <ol class="g12">
          @for (step of t('services.steps'); track step.name) {
            <li class="c4 pila pared" style="gap: 8px"><h3 class="t2">{{ $index + 1 }}. {{ step.name }}</h3><p>{{ step.text }}</p></li>
          }
        </ol>
      </div></section>
      <app-cta [heading]="t('services.ctaTitle')" [text]="t('services.ctaText')" />
    </ng-container>
  `
})
export class ServicesComponent {
  protected lang = inject(LanguageService).currentLang;

  constructor() {
    const seo = inject(SeoService);
    const schema = inject(SchemaService);
    const transloco = inject(TranslocoService);
    effect(() => {
      const page = seo.page();
      if (!page) return;
      const items: ServiceText[] = transloco.translateObject('services.items', {}, page.lang);
      schema.addMultipleSchemas([
        ...items.map(({ name, text }) => ({
          '@context': 'https://schema.org',
          '@type': 'Service',
          name,
          description: text,
          url: pageUrl(page.lang, '/services'),
          provider: { '@id': `${SITE_URL}/#person` }
        })),
        schema.pageBreadcrumbs(page.lang, [{ es: 'Servicios', en: 'Services', path: '/services' }])
      ]);
    });
  }
}
