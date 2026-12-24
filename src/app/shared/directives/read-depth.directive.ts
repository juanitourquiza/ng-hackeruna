import { DestroyRef, Directive, ElementRef, NgZone, afterNextRender, inject, input } from '@angular/core';
import { GoogleAnalyticsService } from '../../core/services/google-analytics.service';

const STEPS = [25, 50, 75, 90];

/** Avisa a Analytics, una vez por tramo, de cuánto se ha leído del elemento. */
@Directive({ selector: '[appReadDepth]', standalone: true })
export class ReadDepthDirective {
  /** Identificador del artículo. */
  appReadDepth = input.required<string>();

  private element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private analytics = inject(GoogleAnalyticsService);
  private pending = [...STEPS];

  constructor() {
    const zone = inject(NgZone);
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => zone.runOutsideAngular(() => {
      const onScroll = () => this.measure();
      window.addEventListener('scroll', onScroll, { passive: true });
      destroyRef.onDestroy(() => window.removeEventListener('scroll', onScroll));
    }));
  }

  private measure(): void {
    if (!this.pending.length) return;
    const { top, height } = this.element.getBoundingClientRect();
    if (!height) return;

    const read = ((window.innerHeight - top) / height) * 100;
    while (this.pending.length && read >= this.pending[0]) {
      this.analytics.trackScrollDepth(this.pending.shift()!, this.appReadDepth());
    }
  }
}
