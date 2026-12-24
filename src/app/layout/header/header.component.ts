import { Component, computed, inject, signal } from '@angular/core';
import { Location } from '@angular/common';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { ThemeService } from '../../core/services/theme.service';
import { splitUrl } from '../../core/seo/site-url';

const SECTIONS = [
  { key: 'news', path: 'archive', match: /^\/(archive|category|post|author)/ },
  { key: 'projects', path: 'portfolio', match: /^\/portfolio/ },
  { key: 'services', path: 'services', match: /^\/services/ },
  { key: 'book', path: 'book', match: /^\/book/ },
  { key: 'about', path: 'about', match: /^\/about/ }
];

@Component({
  selector: 'app-header',
  imports: [RouterLink, TranslocoDirective],
  template: `
    <header class="cab" *transloco="let t">
      <div class="w">
        <a class="marca" [routerLink]="['/', page().lang]" [attr.aria-label]="t('nav.homeLabel')">
          <svg width="26" height="30" viewBox="0 0 100 116" aria-hidden="true"><rect width="100" height="116" fill="#19C3E6" /><path d="M50 14a26 26 0 0 1 13 48.5L72 102H28l9-39.5A26 26 0 0 1 50 14z" fill="#0A1216" /></svg>
          <span>HACKERUNA</span>
        </a>
        <nav class="nav" [attr.aria-label]="t('nav.main')">
          @for (s of sections; track s.key) {
            <a [class.on]="s.match.test(page().path)" [attr.aria-current]="page().path === '/' + s.path ? 'page' : null" [routerLink]="['/', page().lang, s.path]">{{ t('nav.' + s.key) }}</a>
          }
        </nav>
        <details class="menu" #menu (keydown.escape)="menu.open = false">
          <summary>{{ t('nav.menu') }}</summary>
          <nav [attr.aria-label]="t('nav.main')" (click)="menu.open = false">
            @for (s of sections; track s.key) {
              <a [routerLink]="['/', page().lang, s.path]">{{ t('nav.' + s.key) }}</a>
            }
            <a [routerLink]="['/', page().lang, 'contact']">{{ t('nav.contact') }}</a>
            <a [routerLink]="['/', page().lang, 'search']">{{ t('nav.search') }}</a>
            <a [routerLink]="otherUrl()" [queryParamsHandling]="keepQuery()" [attr.lang]="other()">{{ t('nav.otherLanguage') }}</a>
          </nav>
        </details>
        <div class="util">
          <a class="ic" [routerLink]="['/', page().lang, 'search']" [attr.aria-label]="t('nav.search')">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg>
          </a>
          <a class="ic opc" [routerLink]="otherUrl()" [queryParamsHandling]="keepQuery()" [attr.hreflang]="other()" [attr.lang]="other()" [attr.aria-label]="t('nav.switchLanguage')">{{ other().toUpperCase() }}</a>
          <button class="ic" type="button" (click)="theme.toggle()" [attr.aria-label]="t('nav.theme')">
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.4" /><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" /></svg>
          </button>
        </div>
      </div>
      @if (page().path.startsWith('/post/')) { <div class="prog" aria-hidden="true"></div> }
    </header>
  `
})
export class HeaderComponent {
  protected theme = inject(ThemeService);
  protected sections = SECTIONS;

  protected page = signal(splitUrl(inject(Location).path()));
  protected other = computed(() => (this.page().lang === 'es' ? 'en' : 'es'));
  protected otherUrl = computed(() => `/${this.other()}${this.page().path}`);
  protected keepQuery = computed(() => (this.page().path === '/search' ? 'preserve' : ''));

  constructor() {
    inject(Router).events.subscribe(event => {
      if (event instanceof NavigationEnd) this.page.set(splitUrl(event.urlAfterRedirects));
    });
  }
}
