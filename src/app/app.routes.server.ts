import { PrerenderFallback, RenderMode, ServerRoute } from '@angular/ssr';
import { PROJECTS } from './core/data/projects.data';
import { contentIndex } from './core/server/content-backend';

const LANGS = ['es', 'en'];
const inBoth = (values: () => string[], name: string) => async () =>
  values().flatMap(value => LANGS.map(lang => ({ lang, [name]: value })));

const page = (path: string): ServerRoute => ({
  path: path ? `:lang/${path}` : ':lang',
  renderMode: RenderMode.Prerender,
  fallback: PrerenderFallback.Client,
  getPrerenderParams: async () => LANGS.map(lang => ({ lang }))
});

const pages = (path: string, name: string, values: () => string[]): ServerRoute => ({
  path: `:lang/${path}/:${name}`,
  renderMode: RenderMode.Prerender,
  fallback: PrerenderFallback.Client,
  getPrerenderParams: inBoth(values, name)
});

/** Todo se genera al construir, salvo la búsqueda y las direcciones antiguas. */
export const serverRoutes: ServerRoute[] = [
  ...['', 'archive', 'portfolio', 'services', 'book', 'about', 'contact', 'privacy', 'terms', '404'].map(page),
  pages('post', 'slug', () => contentIndex().posts.map(({ slug }) => slug)),
  pages('category', 'slug', () => contentIndex().categories.filter(({ count }) => count > 0).map(({ slug }) => slug)),
  pages('archive', 'year', () => [...new Set(contentIndex().posts.map(({ date }) => date.slice(0, 4)))]),
  pages('portfolio', 'slug', () => PROJECTS.map(({ slug }) => slug)),
  pages('author', 'slug', () => ['juan']),
  { path: '**', renderMode: RenderMode.Client }
];
