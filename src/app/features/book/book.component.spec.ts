import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { describe, expect, it } from 'vitest';
import { LanguageService } from '../../core/services/language.service';
import { BookComponent } from './book.component';
import en from '../../../assets/i18n/en.json';
import es from '../../../assets/i18n/es.json';

const ES = 'https://leanpub.com/programar-con-ia';
const EN = 'https://leanpub.com/build-with-ai';

const links = (lang: 'es' | 'en') => {
  TestBed.configureTestingModule({
    imports: [TranslocoTestingModule.forRoot({ langs: { es, en }, preloadLangs: true, translocoConfig: { availableLangs: ['es', 'en'], defaultLang: lang } })],
    providers: [provideRouter([]), { provide: LanguageService, useValue: { currentLang: signal(lang) } }]
  });
  const fixture = TestBed.createComponent(BookComponent);
  fixture.detectChanges();
  return [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('a[href^="https://leanpub.com"]')];
};

describe('BookComponent', () => {
  it.each([
    { lang: 'es' as const, own: ES, other: EN, otherLang: 'en' },
    { lang: 'en' as const, own: EN, other: ES, otherLang: 'es' }
  ])('en $lang el botón abre la edición propia y ofrece la otra', ({ lang, own, other, otherLang }) => {
    const [main, second, ...rest] = links(lang);
    expect(main.href).toBe(own);
    expect(main.classList).toContain('bt');
    expect(second.href).toBe(other);
    expect(second.hreflang).toBe(otherLang);
    expect(second.textContent?.trim()).toBeTruthy();
    expect(rest).toHaveLength(0);
  });
});
