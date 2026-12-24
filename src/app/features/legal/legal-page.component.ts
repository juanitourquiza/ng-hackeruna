import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

/** Privacidad y términos: solo existen en español. */
@Component({
  selector: 'app-legal-page',
  imports: [RouterLink, TranslocoDirective],
  template: `
    <section class="w entrada cierre" lang="es" *transloco="let t">
      <h1 class="t0">{{ title() }}</h1>
      <p class="gris" style="margin: 16px 0 40px">{{ t('legal.updated') }}</p>
      <div class="g12 regla" style="padding-top: 32px">
        <aside class="c3">
          <nav class="idx" [attr.aria-label]="t('legal.inThis')">
            @for (section of sections(); track section.id) {
              <a [routerLink]="[]" [fragment]="section.id">{{ section.label }}</a>
            }
          </nav>
        </aside>
        <div class="c8 lect"><ng-content /></div>
      </div>
    </section>
  `
})
export class LegalPageComponent {
  title = input.required<string>();
  sections = input.required<Array<{ id: string; label: string }>>();
}
