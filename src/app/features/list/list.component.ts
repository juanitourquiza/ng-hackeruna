import { Component, computed, effect, inject, linkedSignal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { map } from 'rxjs';
import { MagazineService } from '../../core/content/magazine.service';
import { SeoService } from '../../core/seo/seo.service';
import { SITE_URL, SeoLang, pageUrl } from '../../core/seo/site-url';
import { LanguageService } from '../../core/services/language.service';
import { MetaTagsService, shareImage } from '../../core/services/meta-tags.service';
import { SchemaService } from '../../core/services/schema.service';
import { CtaComponent } from '../../shared/components/cta.component';
import { NewsItemComponent } from '../../shared/components/news-item.component';
import { NotFoundComponent } from '../not-found/not-found.component';
import { ListData, ListResult } from './list.resolver';

const TOP_TOPICS = 9;

@Component({
  selector: 'app-list',
  imports: [RouterLink, TranslocoDirective, NewsItemComponent, CtaComponent, NotFoundComponent],
  template: `
    <ng-container *transloco="let t">
      @if (data(); as list) {
        <section class="w entrada">
          <div class="g12 fin">
            <div class="c8 pila">
              @if (list.kind === 'author') { <p class="gris">{{ t('list.author') }}</p> }
              <h1 class="t0">{{ heading() }}</h1>
              @if (dek()) { <p class="dek">{{ dek() }}</p> }
            </div>
            @if (list.kind === 'author') {
              <div class="c4 pila"><a class="bt" [routerLink]="['/', lang(), 'about']">{{ t('list.authorCta') }}</a></div>
            } @else {
              <p class="c4 gris">{{ list.page.total === 1 ? t('list.countOne') : t('list.count', { total: list.page.total }) }}</p>
            }
          </div>
          @if (list.kind !== 'author') {
            <nav class="chips" style="margin-top: 32px" [attr.aria-label]="t(list.kind === 'year' ? 'list.years' : 'list.topics')">
              @if (list.kind === 'year') {
                @for (year of list.years; track year) {
                  <a class="chip" [class.on]="year === list.year" [attr.aria-current]="year === list.year ? 'page' : null" [routerLink]="['/', lang(), 'archive', year]">{{ year }}</a>
                }
              } @else {
                @for (topic of topics(); track topic.id) {
                  <a class="chip" [class.on]="topic.id === list.topic?.id" [attr.aria-current]="topic.id === list.topic?.id ? 'page' : null" [routerLink]="['/', lang(), 'category', topic.slug]">{{ topic.name }} {{ topic.count }}</a>
                }
                @if (topics().length < list.topics.length) {
                  <button class="chip" type="button" (click)="allTopics.set(true)">{{ t('list.allTopics') }}</button>
                }
              }
            </nav>
          }
        </section>
        <section class="w cierre">
          @for (card of cards(); track card.id) { <article [appNews]="card" [excerpt]="list.kind !== 'year'"></article> }
          @if (page() < list.page.pages) {
            <button class="bt" type="button" style="margin-top: 36px" [disabled]="loading()" (click)="more()">{{ t('list.older') }}</button>
          }
        </section>
        <app-cta [heading]="t('list.ctaTitle')" [text]="t('list.ctaText')" to="services" />
      } @else {
        <app-not-found [failed]="result() === 'error'" />
      }
    </ng-container>
  `
})
export class ListComponent {
  private magazine = inject(MagazineService);
  private transloco = inject(TranslocoService);
  private seo = inject(SeoService);
  private meta = inject(MetaTagsService);
  private schema = inject(SchemaService);
  protected lang = inject(LanguageService).currentLang;

  protected result = toSignal(inject(ActivatedRoute).data.pipe(map(data => data['list'] as ListResult)), { requireSync: true });
  protected data = computed(() => {
    const result = this.result();
    return typeof result === 'string' ? null : result;
  });
  protected cards = linkedSignal(() => this.data()?.page.cards ?? []);
  protected page = linkedSignal({ source: this.data, computation: () => 1 });
  protected loading = signal(false);

  protected allTopics = signal(false);
  protected topics = computed(() => {
    const topics = this.data()?.topics ?? [];
    if (this.allTopics()) return topics;
    const top = topics.slice(0, TOP_TOPICS);
    const current = topics.find(({ id }) => id === this.data()?.topic?.id);
    return !current || top.includes(current) ? top : [current, ...top];
  });

  protected heading = computed(() => this.headingFor(this.data(), this.lang()));
  protected dek = computed(() => {
    const data = this.data();
    if (data?.kind === 'topic') return data.topic!.description;
    if (data?.kind === 'year') return '';
    return this.translate(data?.kind === 'author' ? 'list.authorDek' : 'list.allDek', this.lang());
  });

  constructor() {
    effect(() => {
      const page = this.seo.page();
      const data = this.data();
      if (page && data) this.updateMeta(page.lang, page.path, data);
    });
  }

  protected more(): void {
    const data = this.data();
    if (!data || this.loading()) return;
    const page = this.page() + 1;
    this.loading.set(true);
    this.magazine.list({ ...data.query, page }, this.lang()).subscribe({
      next: ({ cards }) => {
        this.loading.set(false);
        if (data !== this.data()) return;
        this.cards.update(shown => [...shown, ...cards.filter(card => !shown.some(({ id }) => id === card.id))]);
        this.page.set(page);
      },
      error: () => this.loading.set(false)
    });
  }

  private headingFor(data: ListData | null, lang: SeoLang): string {
    switch (data?.kind) {
      case 'topic': return data.topic!.name;
      case 'year': return this.translate('list.year', lang, { year: data.year });
      case 'author': return 'Juan Urquiza';
      default: return this.translate('list.allNews', lang);
    }
  }

  private updateMeta(lang: SeoLang, path: string, data: ListData): void {
    const key = { all: 'archive', year: 'year', topic: 'category', author: 'author' }[data.kind];
    const params = { name: data.topic?.name, year: data.year, total: data.page.total };
    const title = this.translate(`seo.${key}.title`, lang, params);
    this.meta.updateMetaTags({
      title,
      description: data.topic?.description || this.translate(`seo.${key}.description`, lang, params),
      lang,
      path,
      ...(data.kind === 'author' ? shareImage('juan-urquiza') : {})
    });
    const url = pageUrl(lang, path);
    this.schema.addMultipleSchemas([
      {
        '@context': 'https://schema.org',
        '@type': data.kind === 'author' ? 'ProfilePage' : 'CollectionPage',
        name: title,
        url,
        inLanguage: lang,
        isPartOf: { '@id': `${SITE_URL}/#website` },
        ...(data.kind === 'author' ? { mainEntity: { '@id': `${SITE_URL}/#person` } } : {})
      },
      this.schema.breadcrumbs([
        { name: this.translate('nav.home', lang), url: pageUrl(lang) },
        { name: this.headingFor(data, lang), url }
      ])
    ]);
  }

  private translate(key: string, lang: SeoLang, params = {}): string {
    return this.transloco.translate(key, params, lang);
  }
}
