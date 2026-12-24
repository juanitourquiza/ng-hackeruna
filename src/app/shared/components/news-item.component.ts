import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Card } from '../../core/content/card';
import { formatDate } from '../../core/content/text';
import { GoogleAnalyticsService } from '../../core/services/google-analytics.service';
import { LanguageService } from '../../core/services/language.service';
import { PictureComponent } from './picture.component';

/** Noticia en una lista: fecha, titular, tema e imagen completa. */
@Component({
  selector: 'article[appNews]',
  imports: [RouterLink, PictureComponent],
  host: { class: 'li fo sube' },
  template: `
    <time [attr.datetime]="card().date.slice(0, 10)">{{ date() }}</time>
    <div class="pila" style="gap: 8px">
      <h3 class="t2"><a [routerLink]="link()" (click)="track()">{{ card().title }}</a></h3>
      @if (excerpt() && card().excerpt) { <p class="gris dek-li">{{ card().excerpt }}</p> }
    </div>
    <span class="tema gris">{{ card().topic?.name }}</span>
    <a class="foto" [routerLink]="link()" (click)="track()" tabindex="-1" aria-hidden="true">
      <app-picture [picture]="card().picture" sizes="(max-width: 760px) 124px, 230px" />
    </a>
  `
})
export class NewsItemComponent {
  card = input.required<Card>({ alias: 'appNews' });
  excerpt = input(false);

  private lang = inject(LanguageService).currentLang;
  private analytics = inject(GoogleAnalyticsService);

  protected link = computed(() => ['/', this.lang(), 'post', this.card().slug]);
  protected date = computed(() => {
    const thisYear = this.card().date.slice(0, 4) === String(new Date().getFullYear());
    return formatDate(this.card().date, this.lang(), thisYear ? 'short' : 'month');
  });

  protected track(): void {
    this.analytics.trackPostClick(this.card().id, this.card().title);
  }
}
