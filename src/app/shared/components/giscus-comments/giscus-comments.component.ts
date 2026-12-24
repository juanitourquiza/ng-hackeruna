import { Component, ElementRef, afterNextRender, inject } from '@angular/core';
import { LanguageService } from '../../../core/services/language.service';
import { ThemeService } from '../../../core/services/theme.service';

/** Comentarios de GitHub Discussions, asociados a la ruta del artículo. */
@Component({ selector: 'app-giscus-comments', template: '' })
export class GiscusCommentsComponent {
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const theme = inject(ThemeService);
    const lang = inject(LanguageService).currentLang;

    afterNextRender(() => {
      const script = document.createElement('script');
      script.src = 'https://giscus.app/client.js';
      script.async = true;
      script.crossOrigin = 'anonymous';
      Object.assign(script.dataset, {
        repo: 'juanitourquiza/ng-hackeruna', repoId: 'R_kgDOQTQzSQ',
        category: 'General', categoryId: 'DIC_kwDOQTQzSc4C0LRM',
        mapping: 'pathname', strict: '0', reactionsEnabled: '1', emitMetadata: '0', inputPosition: 'bottom',
        theme: theme.isDark ? 'dark' : 'light', lang: lang()
      });
      host.appendChild(script);
    });
  }
}
