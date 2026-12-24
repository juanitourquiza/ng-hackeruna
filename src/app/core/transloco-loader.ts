import { Injectable } from '@angular/core';
import { Translation, TranslocoLoader } from '@jsverse/transloco';

/** Los textos van en el propio código: así también existen al generar el HTML. */
@Injectable({ providedIn: 'root' })
export class BundledTranslocoLoader implements TranslocoLoader {
  getTranslation(lang: string): Promise<Translation> {
    return lang === 'en'
      ? import('../../assets/i18n/en.json').then(m => m.default)
      : import('../../assets/i18n/es.json').then(m => m.default);
  }
}
