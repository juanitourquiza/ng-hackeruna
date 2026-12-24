import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OwnProject } from '../../core/data/projects.data';
import { GoogleAnalyticsService } from '../../core/services/google-analytics.service';
import { LanguageService } from '../../core/services/language.service';

/** Producto propio con su captura. */
@Component({
  selector: 'article[appProject]',
  imports: [RouterLink],
  host: { class: 'obra sube' },
  template: `
    <a class="foto" [routerLink]="['/', lang(), 'portfolio', project().slug]" (click)="track()" tabindex="-1" aria-hidden="true">
      <img [src]="project().own.image" alt="" width="1280" height="800" loading="lazy" decoding="async">
    </a>
    <h3 class="t2"><a [routerLink]="['/', lang(), 'portfolio', project().slug]" (click)="track()">{{ project().title }}</a></h3>
    <p>{{ project()[lang()].summary }}</p>
    <p class="gris">{{ project().own.host }}</p>
  `
})
export class ProjectCardComponent {
  project = input.required<OwnProject>({ alias: 'appProject' });
  location = input.required<string>();
  protected lang = inject(LanguageService).currentLang;
  private analytics = inject(GoogleAnalyticsService);

  protected track(): void {
    this.analytics.trackProjectClick(this.project().title, 'case', this.location());
  }
}
