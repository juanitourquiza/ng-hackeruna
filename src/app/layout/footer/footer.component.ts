import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { LanguageService } from '../../core/services/language.service';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, TranslocoDirective],
  templateUrl: './footer.component.html'
})
export class FooterComponent {
  protected lang = inject(LanguageService).currentLang;
  protected year = new Date().getFullYear();
}
