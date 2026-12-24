import { Component, afterNextRender, computed, inject, linkedSignal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslocoDirective } from '@jsverse/transloco';
import { map } from 'rxjs';
import { MagazineService } from '../../core/content/magazine.service';
import { formatDate, todayInEcuador } from '../../core/content/text';
import { OWN_PROJECTS, PROJECTS } from '../../core/data/projects.data';
import { GoogleAnalyticsService } from '../../core/services/google-analytics.service';
import { LanguageService } from '../../core/services/language.service';
import { NewsItemComponent } from '../../shared/components/news-item.component';
import { PictureComponent } from '../../shared/components/picture.component';
import { ProjectCardComponent } from '../../shared/components/project-card.component';
import { NotFoundComponent } from '../not-found/not-found.component';
import { HOME_QUERY, HomeData } from './home.resolver';

@Component({
  selector: 'app-home',
  imports: [RouterLink, TranslocoDirective, NewsItemComponent, PictureComponent, ProjectCardComponent, NotFoundComponent],
  templateUrl: './home.component.html'
})
export class HomeComponent {
  private route = inject(ActivatedRoute);
  protected analytics = inject(GoogleAnalyticsService);
  protected lang = inject(LanguageService).currentLang;

  protected data = toSignal(this.route.data.pipe(map(data => data['home'] as HomeData | null)), { requireSync: true });
  protected latest = linkedSignal(() => this.data()?.latest);
  protected lead = computed(() => this.latest()?.cards[0]);
  protected rest = computed(() => this.latest()?.cards.slice(1) ?? []);
  protected today = computed(() => todayInEcuador(this.lang()));
  protected busiest = computed(() => Math.max(1, ...(this.data()?.years ?? []).map(({ count }) => count)));

  protected featured = OWN_PROJECTS[0];
  protected others = OWN_PROJECTS.slice(1);
  protected projectCount = PROJECTS.length;
  protected formatDate = formatDate;

  constructor() {
    const magazine = inject(MagazineService);
    // La portada se genera una vez al día: al abrirla se comprueba si hay algo más nuevo.
    afterNextRender(() => {
      const lang = this.lang();
      magazine.list({ ...HOME_QUERY, fresh: true }, lang).subscribe({
        next: latest => {
          if (latest.cards.length && lang === this.lang()) this.latest.set(latest);
        },
        error: () => undefined
      });
    });
  }

  protected year(date: string): string {
    return date.slice(0, 4);
  }
}
