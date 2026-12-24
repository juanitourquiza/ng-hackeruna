import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { ArticleHtml, prepareArticle } from '../../core/content/article-html';
import { Card, Picture, Topic, pictureOf, topicsOf } from '../../core/content/card';
import { MagazineService } from '../../core/content/magazine.service';
import { htmlToText } from '../../core/content/text';
import { WpPost } from '../../core/models/wordpress.models';
import { SeoLang, splitUrl } from '../../core/seo/site-url';
import { TranslatedPost, WordpressApiService } from '../../core/services/wordpress-api.service';

const WORDS_PER_MINUTE = 220;

export interface Article extends ArticleHtml {
  id: number;
  slug: string;
  date: string;
  modified: string;
  title: string;
  description: string;
  /** Idioma del texto: español en /en cuando no hay traducción. */
  textLang: SeoLang;
  languages: SeoLang[];
  words: number;
  minutes: number;
  topics: Topic[];
  picture?: Picture;
  related: Card[];
}

export type ArticleResult = Article | 'missing' | 'error';

export function buildArticle(
  post: WpPost, lang: SeoLang, translation: TranslatedPost | null, hasEnglish: boolean, related: Card[]
): Article {
  const text = prepareArticle(translation?.content ?? post.content.rendered, lang);
  const words = htmlToText(text.html).split(' ').length;
  return {
    ...text,
    id: post.id,
    slug: post.slug,
    // WordPress guarda la hora en UTC, sin decirlo.
    date: `${post.date}Z`,
    modified: `${post.modified}Z`,
    title: htmlToText(translation?.title ?? post.title.rendered),
    description: htmlToText(translation?.excerpt ?? post.excerpt.rendered).replace(/\s*\[…\]$/, '…'),
    textLang: translation ? 'en' : 'es',
    languages: hasEnglish || translation ? ['es', 'en'] : ['es'],
    words,
    minutes: Math.max(1, Math.round(words / WORDS_PER_MINUTE)),
    topics: topicsOf(post, lang),
    picture: pictureOf(post),
    related
  };
}

export const articleResolver: ResolveFn<ArticleResult> = (route, state) => {
  const api = inject(WordpressApiService);
  const magazine = inject(MagazineService);
  const { lang } = splitUrl(state.url);

  return api.getPostBySlug(route.paramMap.get('slug')!).pipe(
    switchMap(post => {
      if (!post) return of<ArticleResult>('missing');
      const topic = topicsOf(post, lang)[0];
      return forkJoin([
        // Sin traducción se muestra el original.
        lang === 'en' ? api.getTranslation(post.id).pipe(catchError(() => of(null))) : of(null),
        lang === 'en' ? of(false) : api.getTranslationStatus(post.id).pipe(
          map(status => status.available_languages.includes('en')), catchError(() => of(false))),
        magazine.list({ perPage: 3, category: topic?.id, exclude: post.id }, lang).pipe(
          map(({ cards }) => cards), catchError(() => of<Card[]>([])))
      ]).pipe(map(([translation, hasEnglish, related]): ArticleResult =>
        buildArticle(post, lang, translation?.content ? translation : null, hasEnglish, related)));
    }),
    catchError(() => of<ArticleResult>('error'))
  );
};
