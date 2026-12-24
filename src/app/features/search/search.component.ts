import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { catchError, combineLatest, distinctUntilChanged, map, of, switchMap, tap } from 'rxjs';
import { CardPage, MagazineService } from '../../core/content/magazine.service';
import { PROJECTS } from '../../core/data/projects.data';
import { SeoLang } from '../../core/seo/site-url';
import { GoogleAnalyticsService } from '../../core/services/google-analytics.service';
import { LanguageService } from '../../core/services/language.service';
import { NewsItemComponent } from '../../shared/components/news-item.component';

const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

@Component({
  selector: 'app-search',
  imports: [RouterLink, TranslocoDirective, NewsItemComponent],
  template: `
    <ng-container *transloco="let t">
      <section class="w entrada" style="padding-bottom: 36px">
        <h1 class="t1" style="margin-bottom: 24px">{{ t('search.title') }}</h1>
        <form role="search" class="filas" style="align-items: end" (submit)="submit($event, q.value)">
          <label class="campo" style="flex: 1 1 280px">{{ t('search.label') }}<input #q class="grande" type="search" name="q" [value]="query()"></label>
          <button class="bt" type="submit" style="min-height: 72px">{{ t('search.submit') }}</button>
        </form>
        @if (lang() === 'en') { <p class="gris" style="margin-top: 16px">{{ t('search.spanish') }}</p> }
        @if (page() && total()) {
          <div class="chips" style="margin-top: 24px" role="group" [attr.aria-label]="t('search.filter')">
            @for (option of filters; track option) {
              <button class="chip" type="button" [class.on]="filter() === option" [attr.aria-pressed]="filter() === option" (click)="filter.set(option)">
                {{ t('search.' + option, { n: option === 'projects' ? projects().length : page()!.total }) }}
              </button>
            }
          </div>
        }
      </section>
      <section class="w cierre" [attr.aria-busy]="loading()">
        <p class="solo-lector" role="status">{{ loading() ? t('search.loading') : page() ? total() : '' }}</p>
        @if (loading()) { <p class="cargando">{{ t('search.loading') }}</p> }
        @else if (failed()) { <p class="aviso mal">{{ t('notFound.failDek') }}</p> }
        @else if (page()) {
          @if (!total()) { <p class="dek">{{ t('search.none', { q: query() }) }}</p> }
          @if (filter() !== 'articles') {
            @for (project of projects(); track project.id) {
              <article class="cian resultado"><div class="pila" style="gap: 10px">
                <p class="sello">{{ t('label.project') }}</p>
                <h2 class="t2"><a [routerLink]="['/', lang(), 'portfolio', project.slug]" (click)="analytics.trackProjectClick(project.title, 'case', 'search')">{{ project.title }}</a></h2>
                <p>{{ project[lang()].summary }}</p>
              </div></article>
            }
          }
          @if (filter() !== 'projects') {
            @for (card of page()!.cards; track card.id) { <article [appNews]="card"></article> }
            @if (shown() < page()!.pages) { <button class="bt" type="button" style="margin-top: 36px" [disabled]="loadingMore()" (click)="more()">{{ t('search.more') }}</button> }
          }
        }
      </section>
    </ng-container>
  `
})
export class SearchComponent {
  private router = inject(Router);
  private magazine = inject(MagazineService);
  protected analytics = inject(GoogleAnalyticsService);
  protected lang = inject(LanguageService).currentLang;

  protected filters = ['all', 'articles', 'projects'] as const;
  protected filter = signal<'all' | 'articles' | 'projects'>('all');
  protected query = signal('');
  protected page = signal<CardPage | null>(null);
  protected shown = signal(1);
  protected loading = signal(false);
  protected loadingMore = signal(false);
  protected failed = signal(false);
  protected projects = computed(() => {
    const words = normalize(this.query()).split(/\s+/).filter(word => word.length > 1);
    if (!words.length) return [];
    return PROJECTS.filter(project => {
      const text = normalize([project.title, project[this.lang()].summary, ...project.technologies].join(' '));
      return words.every(word => text.includes(word));
    }).slice(0, 3);
  });
  protected total = computed(() => (this.page()?.total ?? 0) + this.projects().length);

  constructor() {
    const route = inject(ActivatedRoute);
    combineLatest([route.queryParamMap, route.parent!.paramMap]).pipe(
      map(([params, parent]) => ({ q: (params.get('q') ?? '').trim(), lang: parent.get('lang') as SeoLang })),
      distinctUntilChanged((a, b) => a.q === b.q && a.lang === b.lang),
      tap(({ q }) => {
        this.query.set(q);
        this.page.set(null);
        this.shown.set(1);
        this.filter.set('all');
        this.failed.set(false);
        this.loading.set(!!q);
      }),
      switchMap(({ q, lang }) => q
        ? this.magazine.list({ search: q }, lang).pipe(catchError(() => of('failed' as const)))
        : of(null)),
      takeUntilDestroyed()
    ).subscribe(result => {
      this.loading.set(false);
      if (result === 'failed') {
        this.failed.set(true);
        return;
      }
      this.page.set(result);
      if (result) this.analytics.trackSearch(this.query(), result.total);
    });
  }

  protected submit(event: Event, q: string): void {
    event.preventDefault();
    this.router.navigate(['/', this.lang(), 'search'], { queryParams: { q: q.trim() || null } });
  }

  protected more(): void {
    const page = this.shown() + 1;
    const query = this.query();
    this.loadingMore.set(true);
    this.magazine.list({ search: query, page }, this.lang()).subscribe({
      next: ({ cards }) => {
        this.loadingMore.set(false);
        if (query !== this.query()) return;
        this.page.update(current => current && { ...current, cards: [...current.cards, ...cards] });
        this.shown.set(page);
      },
      error: () => this.loadingMore.set(false)
    });
  }
}
