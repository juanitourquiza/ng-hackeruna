import { Component, effect, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { switchMap } from 'rxjs';
import { MagazineService } from '../../core/content/magazine.service';
import { SeoService } from '../../core/seo/seo.service';
import { LanguageService } from '../../core/services/language.service';
import { MetaTagsService } from '../../core/services/meta-tags.service';
import { NewsItemComponent } from '../../shared/components/news-item.component';

/** Dirección inexistente o, con `failed`, contenido que no se pudo cargar. */
@Component({
  selector: 'app-not-found',
  imports: [TranslocoDirective, NewsItemComponent],
  template: `
    <section class="w entrada-cian" *transloco="let t">
      <div class="g12 medio">
        <div class="c7 pila">
          @if (!failed()) { <p style="font-weight: 700">{{ t('notFound.code') }}</p> }
          <h1 class="t0">{{ t(failed() ? 'notFound.failTitle' : 'notFound.title') }}</h1>
          <p class="dek">{{ t(failed() ? 'notFound.failDek' : 'notFound.dek') }}</p>
          @if (failed()) {
            <button class="bt" type="button" (click)="retry()">{{ t('notFound.retry') }}</button>
          } @else {
            <form role="search" [action]="'/' + lang() + '/search'" class="filas fin" style="align-items: end" (submit)="search($event, q.value)">
              <label class="campo" style="flex: 1 1 260px">{{ t('search.label') }}<input #q type="search" name="q"></label>
              <button class="bt" type="submit" style="min-height: 54px">{{ t('search.submit') }}</button>
            </form>
          }
        </div>
        <div class="c5">
          <svg viewBox="0 0 100 160" role="img" [attr.aria-label]="t('notFound.lock')" style="width: min(260px, 60%); height: auto; display: block; margin-inline: auto"><path d="M50 5a40 40 0 0 1 20 74.6L84 155H16l14-75.4A40 40 0 0 1 50 5z" fill="var(--cian)" /></svg>
        </div>
      </div>
      @if (mostRead().length) {
        <div style="margin-top: 72px">
          <div class="regla cabsec"><h2 class="t2">{{ t('notFound.mostRead') }}</h2></div>
          @for (card of mostRead(); track card.id) { <article [appNews]="card"></article> }
        </div>
      }
    </section>
  `
})
export class NotFoundComponent {
  failed = input(false);

  private router = inject(Router);
  private magazine = inject(MagazineService);
  protected lang = inject(LanguageService).currentLang;

  protected mostRead = toSignal(
    this.magazine.site().pipe(switchMap(({ mostRead }) => this.magazine.toCards(mostRead, this.lang()))),
    { initialValue: [] }
  );

  constructor() {
    const seo = inject(SeoService);
    const meta = inject(MetaTagsService);
    const transloco = inject(TranslocoService);
    effect(() => {
      const page = seo.page();
      if (!page) return;
      meta.updateMetaTags({
        ...page,
        title: transloco.translate('notFound.metaTitle', {}, page.lang),
        description: transloco.translate('notFound.dek', {}, page.lang),
        noindex: true
      });
    });
  }

  protected retry(): void {
    location.reload();
  }

  protected search(event: Event, q: string): void {
    event.preventDefault();
    if (q.trim()) this.router.navigate(['/', this.lang(), 'search'], { queryParams: { q: q.trim() } });
  }
}
