import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { describe, expect, it } from 'vitest';
import { OWN_PROJECTS, PROJECTS, projectForArticle } from '../../core/data/projects.data';
import { PortfolioComponent } from './portfolio.component';
import es from '../../../assets/i18n/es.json';

const render = () => {
  TestBed.configureTestingModule({
    imports: [TranslocoTestingModule.forRoot({ langs: { es, en: es }, preloadLangs: true, translocoConfig: { availableLangs: ['es', 'en'], defaultLang: 'es' } })],
    providers: [provideRouter([])]
  });
  const fixture = TestBed.createComponent(PortfolioComponent);
  fixture.detectChanges();
  return fixture;
};

describe('Datos de proyectos', () => {
  it('no repite ids ni direcciones y tiene textos en ambos idiomas', () => {
    expect(new Set(PROJECTS.map(({ id }) => id)).size).toBe(PROJECTS.length);
    expect(new Set(PROJECTS.map(({ slug }) => slug)).size).toBe(PROJECTS.length);
    PROJECTS.forEach(project => {
      for (const lang of ['es', 'en'] as const) {
        expect(project[lang].summary).toBeTruthy();
        expect(project[lang].description).toBeTruthy();
      }
    });
  });

  it('los productos propios son los cuatro acordados', () => {
    expect(OWN_PROJECTS.map(({ slug }) => slug)).toEqual(['pulsai', 'mitimbra', 'agendugo', 'shipframe']);
  });

  it('un artículo de IA se acompaña de un producto de IA; uno que nombra un producto, de ese', () => {
    expect(projectForArticle(10, ['ia'], 'Claude aprende').category).toBe('ai');
    expect(projectForArticle(10, ['ia'], 'Novedades de MiTimbra').slug).toBe('mitimbra');
  });
});

describe('PortfolioComponent', () => {
  it('muestra todos los proyectos y enlaza a su página', () => {
    const element: HTMLElement = render().nativeElement;
    PROJECTS.forEach(({ slug }) => expect(element.querySelector(`h3 a[href="/es/portfolio/${slug}"]`)).not.toBeNull());
  });

  it('cada filtro muestra algo y entre todos cubren la lista', () => {
    const component = render().componentInstance;
    const all = component.visible().length;
    const counts = component.filters.filter(filter => filter !== 'all').map(filter => {
      component.selected.set(filter);
      return component.visible().length;
    });
    expect(counts.every(count => count > 0)).toBe(true);
    expect(counts.reduce((sum, count) => sum + count)).toBe(all);
  });
});
