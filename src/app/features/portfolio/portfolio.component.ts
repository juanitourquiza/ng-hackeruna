import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { OWN_PROJECTS, PROJECTS, ProjectCategory } from '../../core/data/projects.data';
import { SeoService } from '../../core/seo/seo.service';
import { pageUrl } from '../../core/seo/site-url';
import { LanguageService } from '../../core/services/language.service';
import { SchemaService } from '../../core/services/schema.service';
import { CtaComponent } from '../../shared/components/cta.component';
import { ProjectCardComponent } from '../../shared/components/project-card.component';

type Filter = 'all' | ProjectCategory;

@Component({
  selector: 'app-portfolio',
  imports: [RouterLink, TranslocoDirective, ProjectCardComponent, CtaComponent],
  template: `
    <ng-container *transloco="let t">
      <section class="cian"><div class="w entrada-cian"><div class="g12 fin">
        <div class="c8 pila"><h1 class="t0">{{ t('portfolio.title') }}</h1><p class="dek">{{ t('portfolio.dek') }}</p></div>
        <div class="c4"><a class="bt" [routerLink]="['/', lang(), 'services']">{{ t('portfolio.work') }}</a></div>
      </div></div></section>
      <section class="w cierre" style="padding-top: clamp(32px, 4vw, 56px)">
        <h2 class="t1" style="margin-bottom: 28px">{{ t('portfolio.own') }}</h2>
        <div class="obras grandes">@for (project of own; track project.id) { <article [appProject]="project" location="portfolio"></article> }</div>
        <h2 class="t1" style="margin-bottom: 24px">{{ t('portfolio.others') }}</h2>
        <div class="chips" role="group" [attr.aria-label]="t('portfolio.filter')" style="margin-bottom: 32px">
          @for (filter of filters; track filter) {
            <button class="chip" type="button" [class.on]="filter === selected()" [attr.aria-pressed]="filter === selected()" (click)="selected.set(filter)">{{ t('portfolio.' + filter) }}</button>
          }
        </div>
        @for (project of visible(); track project.id) {
          <article class="fila"><div class="g12">
            <h3 class="c5 t2"><a [routerLink]="['/', lang(), 'portfolio', project.slug]">{{ project.title }}</a></h3>
            <p class="c4">{{ project[lang()].summary }}<br><span class="gris">{{ project.technologies.slice(0, 3).join(', ') }}</span></p>
            <p class="c3 gris">{{ t('portfolio.' + project.category) }}, {{ project.period }}</p>
          </div></article>
        }
      </section>
      <app-cta [heading]="t('portfolio.ctaTitle')" [text]="t('portfolio.ctaText')" />
    </ng-container>
  `
})
export class PortfolioComponent {
  protected lang = inject(LanguageService).currentLang;
  protected own = OWN_PROJECTS;
  private others = PROJECTS.filter(project => !project.own);

  readonly filters: Filter[] = ['all', 'fullstack', 'web', 'blockchain', 'pwa'];
  readonly selected = signal<Filter>('all');
  readonly visible = computed(() =>
    this.others.filter(({ category }) => this.selected() === 'all' || category === this.selected()));

  constructor() {
    const seo = inject(SeoService);
    const schema = inject(SchemaService);
    effect(() => {
      const page = seo.page();
      if (!page) return;
      const url = pageUrl(page.lang, '/portfolio');
      schema.addMultipleSchemas([
        {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          itemListElement: PROJECTS.map(({ title, slug }, index) => ({
            '@type': 'ListItem', position: index + 1, name: title, url: `${url}/${slug}`
          }))
        },
        schema.pageBreadcrumbs(page.lang, [{ es: 'Proyectos', en: 'Projects', path: '/portfolio' }])
      ]);
    });
  }
}
