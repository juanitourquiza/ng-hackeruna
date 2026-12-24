import { Location } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import { ResolveEnd, Router } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { SeoLang, splitUrl } from '../seo/site-url';

/** El idioma lo decide la URL, igual en el servidor que en el navegador. */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private transloco = inject(TranslocoService);
  private lang = signal<SeoLang>(splitUrl(inject(Location).path()).lang);

  readonly currentLang = this.lang.asReadonly();

  constructor() {
    this.transloco.setActiveLang(this.lang());

    // ResolveEnd: los textos y datos nuevos ya llegaron y la página aún no se ha dibujado.
    inject(Router).events.subscribe(event => {
      if (!(event instanceof ResolveEnd)) return;
      const { lang } = splitUrl(event.urlAfterRedirects);
      if (lang === this.lang()) return;
      this.lang.set(lang);
      this.transloco.setActiveLang(lang);
    });
  }
}
