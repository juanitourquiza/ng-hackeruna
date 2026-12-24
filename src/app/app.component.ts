import { ApplicationRef, Component, afterNextRender, computed, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { HeaderComponent } from './layout/header/header.component';
import { FooterComponent } from './layout/footer/footer.component';
import { SeoService } from './core/seo/seo.service';
import { GoogleAnalyticsService } from './core/services/google-analytics.service';

const ADSENSE = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7207443809240873';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HeaderComponent, FooterComponent, TranslocoDirective],
  template: `
    <ng-container *transloco="let t">
      <a class="saltar" [href]="router.url.split('#')[0] + '#contenido'" (click)="skip($event)">{{ t('nav.skip') }}</a>
    </ng-container>
    <app-header />
    @if (loading()) { <div class="barra-carga" aria-hidden="true"></div> }
    <main id="contenido" tabindex="-1"><router-outlet /></main>
    <app-footer />
  `
})
export class AppComponent {
  protected router = inject(Router);
  /** Navegación dentro del sitio; la primera página ya viene dibujada. */
  protected loading = computed(() => {
    const navigation = this.router.currentNavigation();
    return !!navigation && navigation.id > 1;
  });

  constructor() {
    inject(SeoService).init();
    const analytics = inject(GoogleAnalyticsService);
    analytics.init();
    const app = inject(ApplicationRef);

    afterNextRender(() => {
      analytics.trackTrafficSource();
      // Los anuncios insertan elementos en la página: antes de que Angular la reconozca, la romperían.
      app.whenStable().then(() => {
        const script = document.createElement('script');
        script.src = ADSENSE;
        script.async = true;
        script.crossOrigin = 'anonymous';
        document.head.appendChild(script);
      });
    });
  }

  protected skip(event: Event): void {
    event.preventDefault();
    document.getElementById('contenido')?.focus();
  }
}
