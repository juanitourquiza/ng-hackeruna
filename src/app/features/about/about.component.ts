import { Component, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { SeoService } from '../../core/seo/seo.service';
import { SITE_URL, pageUrl } from '../../core/seo/site-url';
import { LanguageService } from '../../core/services/language.service';
import { SchemaService } from '../../core/services/schema.service';

@Component({
  selector: 'app-about',
  imports: [RouterLink, TranslocoDirective],
  styles: `.retrato{display:block;width:100%;height:auto;aspect-ratio:4/5;max-height:620px;object-fit:cover;object-position:50% 45%}`,
  template: `
    <ng-container *transloco="let t">
      <section class="w entrada"><div class="g12 fin">
        <div class="c7 pila">
          <h1 class="t0">{{ t('about.title') }}</h1>
          <p class="dek">{{ t('about.dek') }}</p>
          <div class="filas">
            <a class="bt" [routerLink]="['/', lang(), 'contact']">{{ t('about.write') }}</a>
            <a class="bt linea" [routerLink]="['/', lang(), 'portfolio']">{{ t('about.projects') }}</a>
          </div>
          <p class="meta">
            <a href="https://github.com/juanitourquiza" target="_blank" rel="me noopener">GitHub</a>
            <a href="https://www.linkedin.com/in/juanitourquiza" target="_blank" rel="me noopener">LinkedIn</a>
            <a href="https://juanitourquiza.github.io" target="_blank" rel="me noopener">juanitourquiza.github.io</a>
          </p>
        </div>
        <img class="c5 retrato" src="/assets/juan-urquiza.jpg" [alt]="t('about.photo')" width="900" height="900" fetchpriority="high">
      </div></section>
      <section class="w cierre"><dl class="numeros">
        @for (stat of t('about.stats'); track stat.label) { <div class="pared"><dt class="t0">{{ stat.value }}</dt><dd class="gris">{{ stat.label }}</dd></div> }
      </dl></section>
      <section class="fondo2"><div class="w sec">
        <h2 class="t1" style="margin-bottom: 28px">{{ t('about.career') }}</h2>
        @for (job of t('about.timeline'); track job.org) {
          <article class="fila sube"><div class="g12">
            <p class="c3" style="font-weight: 700">{{ job.period }}</p>
            <h3 class="c4 t3">{{ job.role }}<br><span class="gris">{{ job.org }}</span></h3>
            <p class="c5">{{ job.detail }}</p>
          </div></article>
        }
      </div></section>
      <section class="w sec"><div class="g12">
        <h2 class="c4 t1">{{ t('about.stack') }}</h2>
        <ul class="c8 etiquetas">@for (tech of technologies; track tech) { <li>{{ tech }}</li> }</ul>
      </div></section>
      <section class="cian portal"><div class="w sec"><div class="g12 fin">
        <div class="c8 pila"><p class="sello">{{ t('label.book') }}</p><h2 class="t1" lang="es">{{ t('book.title') }}</h2></div>
        <div class="c4"><a class="bt" [routerLink]="['/', lang(), 'book']">{{ t('about.bookCta') }}</a></div>
      </div></div></section>
    </ng-container>
  `
})
export class AboutComponent {
  protected lang = inject(LanguageService).currentLang;
  protected technologies = [
    'Angular', 'React', 'Vue.js', 'TypeScript', 'PHP', 'Symfony', 'Laravel', 'C#', '.NET', 'Java', 'Node.js', 'Python',
    'MCP', 'Claude', 'Solidity', 'Ethereum', 'Kali Linux', 'OWASP', 'Docker', 'Nginx', 'MySQL', 'PostgreSQL', 'PWA', 'React Native'
  ];

  constructor() {
    const seo = inject(SeoService);
    const schema = inject(SchemaService);
    effect(() => {
      const page = seo.page();
      if (!page) return;
      const url = pageUrl(page.lang, '/about');
      schema.addMultipleSchemas([
        {
          '@context': 'https://schema.org',
          '@type': 'ProfilePage',
          url,
          inLanguage: page.lang,
          mainEntity: {
            '@type': 'Person',
            '@id': `${SITE_URL}/#person`,
            name: 'Juan Urquiza',
            url,
            image: `${SITE_URL}/assets/juan-urquiza.jpg`,
            knowsAbout: this.technologies,
            worksFor: { '@id': `${SITE_URL}/#organization` },
            alumniOf: [
              { '@type': 'CollegeOrUniversity', name: 'Pontificia Universidad Católica del Ecuador (PUCE)' },
              { '@type': 'CollegeOrUniversity', name: 'Universidad Autónoma de Quito (UNAQ)' }
            ]
          }
        },
        schema.pageBreadcrumbs(page.lang, [{ es: 'Sobre mí', en: 'About', path: '/about' }])
      ]);
    });
  }
}
