import { ApplicationConfig, inject, isDevMode, provideAppInitializer, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { provideClientHydration, withHttpTransferCacheOptions } from '@angular/platform-browser';
import { TranslocoService, provideTransloco } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';

import { routes } from './app.routes';
import { LanguageService } from './core/services/language.service';
import { BundledTranslocoLoader } from './core/transloco-loader';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' })),
    provideHttpClient(withFetch()),
    provideClientHydration(withHttpTransferCacheOptions({ includeHeaders: ['X-WP-Total', 'X-WP-TotalPages'] })),
    provideTransloco({
      config: {
        availableLangs: ['es', 'en'],
        defaultLang: 'es',
        fallbackLang: 'es',
        reRenderOnLangChange: true,
        prodMode: !isDevMode(),
        missingHandler: { useFallbackTranslation: true }
      },
      loader: BundledTranslocoLoader
    }),
    // Los textos deben estar antes del primer dibujo para conservar el HTML generado.
    provideAppInitializer(() => firstValueFrom(inject(TranslocoService).load(inject(LanguageService).currentLang())))
  ]
};
