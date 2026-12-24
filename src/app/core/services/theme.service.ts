import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';

const STORAGE_KEY = 'hackeruna-theme';

/** El tema guardado lo aplica index.html antes de pintar; aquí solo se cambia. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private document = inject(DOCUMENT);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  get isDark(): boolean {
    return this.document.documentElement.classList.contains('dark');
  }

  toggle(): void {
    if (!this.isBrowser) return;
    const dark = !this.isDark;
    this.document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem(STORAGE_KEY, dark ? 'dark' : 'light');
    } catch {
      // Almacenamiento bloqueado: el cambio vale para esta visita.
    }
  }
}
