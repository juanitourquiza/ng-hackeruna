import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { Card } from '../../core/content/card';
import { CardPage, MagazineService, SiteData } from '../../core/content/magazine.service';
import { SeoLang, splitUrl } from '../../core/seo/site-url';

export interface HomeData {
  latest: CardPage;
  years: SiteData['years'];
  security: Array<{ card: Card; score: string }>;
  rescued: Array<{ card: Card; label: 'onThisDay' | 'fromArchive' | 'mostRead' }>;
}

export const HOME_QUERY = { perPage: 6 };

/** `null` cuando no se pudo cargar. */
export const homeResolver: ResolveFn<HomeData | null> = (_route, state) => {
  const magazine = inject(MagazineService);
  const { lang } = splitUrl(state.url);

  return forkJoin([magazine.list(HOME_QUERY, lang), magazine.site()]).pipe(
    switchMap(([latest, site]) => withArchive(magazine, latest, site, lang)),
    catchError(() => of(null))
  );
};

function withArchive(magazine: MagazineService, latest: CardPage, site: SiteData, lang: SeoLang) {
  const shown = new Set(latest.cards.map(({ id }) => id));
  const rescued = ([
    [site.onThisDay, 'onThisDay'], [site.archive, 'fromArchive'],
    [site.mostRead.find(({ id }) => !shown.has(id)), 'mostRead']
  ] as const).flatMap(([post, label]) => (post ? [{ post, label }] : []));

  return forkJoin([
    magazine.toCards(site.security, lang),
    magazine.toCards(rescued.map(({ post }) => post), lang)
  ]).pipe(map(([security, cards]): HomeData => ({
    latest,
    years: site.years,
    security: security.map((card, i) => ({ card, score: site.security[i].score })),
    rescued: cards.map((card, i) => ({ card, label: rescued[i].label }))
  })));
}
