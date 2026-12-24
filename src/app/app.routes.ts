import { Routes } from '@angular/router';
import { legacyCategoryGuard } from './core/seo/legacy-category.guard';
import { RouteSeo } from './core/seo/seo.service';
import { isSeoLang } from './core/seo/site-url';

const seo = (key: string, options: Omit<RouteSeo, 'key'> = {}): { seo: RouteSeo } => ({
  seo: { key, ...options }
});

// Routes without language prefix (will be wrapped with :lang)
const contentRoutes: Routes = [
  {
    path: '',
    canActivate: [legacyCategoryGuard],
    data: seo('home'),
    loadComponent: () => import('./features/home/home.component').then(m => m.HomeComponent)
  },
  {
    path: 'post/:slug',
    loadComponent: () => import('./features/post/post-detail.component').then(m => m.PostDetailComponent)
  },
  {
    path: 'author/:slug',
    data: seo('author', { noindex: true }),
    loadComponent: () => import('./features/author/author.component').then(m => m.AuthorComponent)
  },
  {
    path: 'category/:slug',
    loadComponent: () => import('./features/home/home.component').then(m => m.HomeComponent)
  },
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
    loadComponent: () => import('./features/privacy/privacy.component').then(m => m.PrivacyComponent)
  },
  {
    path: 'terms',
    data: seo('terms', { spanishOnly: true }),
    loadComponent: () => import('./features/terms/terms.component').then(m => m.TermsComponent)
  }
];

export const routes: Routes = [
  // Redirect root to default language
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'es'
  },
  // Language-prefixed routes
  {
    path: ':lang',
    // Sin esto, /contact se leía como idioma "contact" y mostraba el home.
    canMatch: [(_route, segments) => isSeoLang(segments[0]?.path)],
    children: contentRoutes
  },
  // Fallback for old URLs without language prefix (redirect to Spanish)
  ...contentRoutes
    .filter(route => route.path)
    .map(route => ({ path: route.path, redirectTo: `es/${route.path}` })),
  // Catch-all redirect
  {
    path: '**',
    redirectTo: 'es'
  }
];
