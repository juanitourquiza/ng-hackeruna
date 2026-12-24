import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, shareReplay, switchMap } from 'rxjs';
import { WpPost } from '../models/wordpress.models';
import { SeoLang } from '../seo/site-url';
import { PostQuery, WordpressApiService } from '../services/wordpress-api.service';
import { Card, EnglishTitles, toCard } from './card';

/** Datos de la portada calculados al generar el sitio (scripts/fetch-content.mjs). */
export interface SiteData {
  total: number;
  years: Array<{ year: number; count: number }>;
  security: Array<WpPost & { score: string }>;
  onThisDay: WpPost | null;
  archive: WpPost | null;
  mostRead: WpPost[];
}

export interface CardPage { cards: Card[]; total: number; pages: number }

const NO_DATA: SiteData = { total: 0, years: [], security: [], onThisDay: null, archive: null, mostRead: [] };

/** Noticias listas para mostrar, en el idioma de la página. */
@Injectable({ providedIn: 'root' })
export class MagazineService {
  private http = inject(HttpClient);
  private api = inject(WordpressApiService);

  // Son comunes a muchas páginas: no se copian dentro de cada HTML generado.
  private english$ = this.http.get<EnglishTitles>('/data/en.json', { transferCache: false })
    .pipe(catchError(() => of<EnglishTitles>({})), shareReplay(1));
  private site$ = this.http.get<SiteData>('/data/site.json', { transferCache: false })
    .pipe(catchError(() => of(NO_DATA)), shareReplay(1));

  site(): Observable<SiteData> {
    return this.site$;
  }

  toCards(posts: WpPost[], lang: SeoLang): Observable<Card[]> {
    const english$ = lang === 'en' ? this.english$ : of<EnglishTitles>({});
    return english$.pipe(map(english => posts.map(post => toCard(post, lang, english))));
  }

  list(query: PostQuery, lang: SeoLang): Observable<CardPage> {
    return this.api.getPosts(query).pipe(
      switchMap(({ data, total, totalPages }) =>
        this.toCards(data, lang).pipe(map(cards => ({ cards, total, pages: totalPages }))))
    );
  }

  /** Todas las noticias de un año, para que cada una tenga un enlace en el sitio. */
  year(year: number, lang: SeoLang): Observable<CardPage> {
    const query = { year, perPage: 100 };
    return this.list(query, lang).pipe(
      switchMap(first => first.pages <= 1 ? of(first) : forkJoin(
        Array.from({ length: first.pages - 1 }, (_, i) => this.list({ ...query, page: i + 2 }, lang))
      ).pipe(map(rest => ({ ...first, pages: 1, cards: [first, ...rest].flatMap(({ cards }) => cards) }))))
    );
  }
}
