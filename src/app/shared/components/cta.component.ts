import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { LanguageService } from '../../core/services/language.service';

/** Cierre de página en cian: siempre lleva a trabajar con Juan. */
@Component({
  selector: 'app-cta',
  imports: [RouterLink, TranslocoDirective],
  template: `
    <section class="cian portal" *transloco="let t">
      <div class="w sec"><div class="g12 fin">
        <div class="c8 pila"><p class="sello">{{ t('label.work') }}</p><h2 class="t1">{{ heading() }}</h2></div>
        <div class="c4 pila">
          <p>{{ text() }}</p>
          <a class="bt" [routerLink]="['/', lang(), to()]" [queryParams]="to() === 'contact' ? { topic: 'project' } : null">
            {{ t(to() === 'contact' ? 'services.write' : 'home.seeServices') }}
          </a>
        </div>
      </div></div>
    </section>
  `
})
export class CtaComponent {
  heading = input.required<string>();
  text = input.required<string>();
  to = input<'contact' | 'services'>('contact');
  protected lang = inject(LanguageService).currentLang;
}
