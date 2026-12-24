import { ActivatedRouteSnapshot, Route, Routes } from '@angular/router';
import { inject } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { projectBySlug } from './core/data/projects.data';
import { legacyCategoryGuard } from './core/seo/legacy-category.guard';
import { RouteSeo } from './core/seo/seo.service';
import { isSeoLang } from './core/seo/site-url';
import { articleResolver } from './features/post/article.resolver';
import { homeResolver } from './features/home/home.resolver';
import { listResolver } from './features/list/list.resolver';

const seo = (key: string, options: Omit<RouteSeo, 'key'> = {}): { seo: RouteSeo } => ({ seo: { key, ...options } });

const fullPath = (route: ActivatedRouteSnapshot) => route.pathFromRoot.flatMap(r => r.url).join('/');
/** Vuelve a pedir los datos si cambia la dirección o el idioma, no al saltar a un ancla. */
const onPathChange: Route['runGuardsAndResolvers'] = (from, to) => fullPath(from) !== fullPath(to);

const list = () => import('./features/list/list.component').then(m => m.ListComponent);
const notFound = () => import('./features/not-found/not-found.component').then(m => m.NotFoundComponent);

// Rutas sin idioma; van dentro de :lang.
const contentRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [legacyCategoryGuard],
    data: seo('home'),
    resolve: { home: homeResolver },
    runGuardsAndResolvers: (from, to) => fullPath(from) !== fullPath(to) || to.queryParamMap.has('category'),
    loadComponent: () => import('./features/home/home.component').then(m => m.HomeComponent)
  },
  {
    path: 'post/:slug',
    resolve: { article: articleResolver },
    runGuardsAndResolvers: onPathChange,
    loadComponent: () => import('./features/post/post-detail.component').then(m => m.PostDetailComponent)
  },
  ...['archive', 'archive/:year', 'category/:slug', 'author/:slug'].map((path): Route => ({
    path, resolve: { list: listResolver }, runGuardsAndResolvers: onPathChange, loadComponent: list
  })),
  {
    path: 'search',
    data: seo('search', { noindex: true }),
    loadComponent: () => import('./features/search/search.component').then(m => m.SearchComponent)
  },
  {
    path: 'portfolio',
    data: seo('portfolio'),
    loadComponent: () => import('./features/portfolio/portfolio.component').then(m => m.PortfolioComponent)
  },
  {
    path: 'portfolio/:slug',
    canMatch: [(_route, segments) => !!projectBySlug(segments[1]?.path)],
    loadComponent: () => import('./features/portfolio/case.component').then(m => m.CaseComponent)
  },
  {
    path: 'services',
    data: seo('services'),
    loadComponent: () => import('./features/services/services.component').then(m => m.ServicesComponent)
  },
  {
    path: 'book',
    data: seo('book'),
    loadComponent: () => import('./features/book/book.component').then(m => m.BookComponent)
  },
  {
    path: 'about',
    data: seo('about'),
    loadComponent: () => import('./features/about/about.component').then(m => m.AboutComponent)
  },
  {
    path: 'contact',
    data: seo('contact'),
    loadComponent: () => import('./features/contact/contact.component').then(m => m.ContactComponent)
  },
  {
    path: 'privacy',
    data: seo('privacy', { spanishOnly: true }),
    loadComponent: () => import('./features/legal/privacy.component').then(m => m.PrivacyComponent)
  },
  {
    path: 'terms',
    data: seo('terms', { spanishOnly: true }),
    loadComponent: () => import('./features/legal/terms.component').then(m => m.TermsComponent)
  }
];

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'es' },
  {
    path: ':lang',
    // Sin esto, /contact se leía como idioma "contact" y mostraba el home.
    canMatch: [(_route, segments) => isSeoLang(segments[0]?.path)],
    resolve: { texts: (route: ActivatedRouteSnapshot) => inject(TranslocoService).load(route.params['lang']) },
    children: [
      ...contentRoutes,
      // Página que el servidor entrega con código 404.
      { path: '404', loadComponent: notFound },
      { path: '**', loadComponent: notFound }
    ]
  },
  // Direcciones antiguas, sin idioma.
  ...contentRoutes.filter(route => route.path).map(({ path }) => ({ path, redirectTo: `es/${path}` })),
  { path: '**', loadComponent: notFound }
];
