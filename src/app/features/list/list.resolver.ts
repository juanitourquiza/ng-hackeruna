import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { Topic, topicName } from '../../core/content/card';
import { CardPage, MagazineService } from '../../core/content/magazine.service';
import { htmlToText } from '../../core/content/text';
import { splitUrl } from '../../core/seo/site-url';
import { PostQuery, WordpressApiService } from '../../core/services/wordpress-api.service';

export interface ListData {
  kind: 'all' | 'year' | 'topic' | 'author';
  query: PostQuery;
  page: CardPage;
  topics: Topic[];
  years: number[];
  topic?: Topic & { description: string };
  year?: number;
}

export const PAGE_SIZE = 12;
/** ID en WordPress de quien escribe Hackeruna. */
const JUAN_ID = 1;

export type ListResult = ListData | 'missing' | 'error';

/** Listas de noticias: todas, por año, por tema y por autor. */
export const listResolver: ResolveFn<ListResult> = (route, state) => {
  const magazine = inject(MagazineService);
  const { lang, path } = splitUrl(state.url);
  const [kind] = path.split('/').filter(Boolean);
  const slug = route.paramMap.get('slug');
  const year = Number(route.paramMap.get('year'));

  if (kind === 'author' && slug !== 'juan') return 'missing';
  if (route.paramMap.has('year') && !/^20\d\d$/.test(route.paramMap.get('year')!)) return 'missing';

  return forkJoin([inject(WordpressApiService).getCategories(), magazine.site()]).pipe(
    switchMap(([categories, site]) => {
      const topics = categories.filter(({ count }) => count > 0)
        .map(category => ({ id: category.id, slug: category.slug, count: category.count, name: topicName(category, lang) }));
      const shared = { topics, years: site.years.map(item => item.year).reverse() };

      if (year) {
        return magazine.year(year, lang).pipe(map((page): ListResult =>
          page.total ? { ...shared, kind: 'year', year, page, query: { year } } : 'missing'));
      }

      const topic = topics.find(item => item.slug === slug);
      if (kind === 'category' && !topic) return of<ListResult>('missing');

      const query: PostQuery = { perPage: PAGE_SIZE, ...(topic ? { category: topic.id } : {}), ...(kind === 'author' ? { author: JUAN_ID } : {}) };
      const description = lang === 'es' ? htmlToText(categories.find(({ id }) => id === topic?.id)?.description) : '';
      return magazine.list(query, lang).pipe(map((page): ListResult => ({
        ...shared, page, query,
        kind: topic ? 'topic' : kind === 'author' ? 'author' : 'all',
        ...(topic ? { topic: { ...topic, description } } : {})
      })));
    }),
    catchError(() => of<ListResult>('error'))
  );
};
