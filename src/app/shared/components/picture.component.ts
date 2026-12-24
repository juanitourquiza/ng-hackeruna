import { Component, input } from '@angular/core';
import { Picture } from '../../core/content/card';

/** Imagen de una noticia. Sin imagen queda la cerradura de la marca. */
@Component({
  selector: 'app-picture',
  styles: `:host{display:block}.vacia{display:grid;place-items:center;aspect-ratio:1200/630;background:var(--papel2)}`,
  template: `
    @if (picture(); as p) {
      <img [src]="p.src" [attr.srcset]="p.srcset || null" [attr.sizes]="p.srcset ? sizes() : null" [alt]="alt()"
        [attr.width]="p.width" [attr.height]="p.height" [style.aspect-ratio]="natural() ? 'auto' : null"
        [attr.loading]="priority() ? 'eager' : 'lazy'" [attr.fetchpriority]="priority() ? 'high' : null" decoding="async">
    } @else {
      <span class="vacia"><svg width="60" height="96" viewBox="0 0 100 160" aria-hidden="true"><path d="M50 5a40 40 0 0 1 20 74.6L84 155H16l14-75.4A40 40 0 0 1 50 5z" fill="var(--linea)" /></svg></span>
    }
  `
})
export class PictureComponent {
  picture = input.required<Picture | undefined>();
  sizes = input('230px');
  alt = input('');
  priority = input(false);
  /** Proporción original, para la portada del artículo. */
  natural = input(false);
}
