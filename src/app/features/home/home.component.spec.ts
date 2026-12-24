import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of, throwError } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { MagazineService } from '../../core/content/magazine.service';
import { HomeComponent } from './home.component';
import { HomeData } from './home.resolver';
import es from '../../../assets/i18n/es.json';

const card = (id: number, title = `Noticia ${id}`) => ({ id, slug: `n-${id}`, title, excerpt: '', date: '2026-12-22T00:00:00' });
const page = (...cards: ReturnType<typeof card>[]) => ({ cards, total: 701, pages: 117 });

const render = async (home: HomeData | null, fresh: ReturnType<typeof page> | null = page(card(1), card(2))) => {
  const list = () => (fresh ? of(fresh) : throwError(() => new Error('sin red')));
  TestBed.configureTestingModule({
    imports: [TranslocoTestingModule.forRoot({ langs: { es, en: es }, preloadLangs: true, translocoConfig: { availableLangs: ['es', 'en'], defaultLang: 'es' } })],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { data: of({ home }) } },
      { provide: MagazineService, useValue: { list, site: () => of({ mostRead: [] }), toCards: () => of([]) } }
    ]
  });
  const fixture = TestBed.createComponent(HomeComponent);
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
};

const HOME: HomeData = {
  latest: page(card(1), card(2)),
  years: [{ year: 2010, count: 69 }, { year: 2011, count: 177 }],
  security: [{ card: card(9, 'Falla crítica'), score: '9.8' }],
  rescued: []
};

describe('Portada', () => {
  it('un solo h1 y la noticia más reciente al frente', async () => {
    const element = await render(HOME);
    expect(element.querySelectorAll('h1').length).toBe(1);
    expect(element.querySelector('.portada h2')?.textContent).toBe('Noticia 1');
  });

  it('si se publicó algo después de generar la página, lo muestra', async () => {
    const element = await render(HOME, page(card(3, 'Recién publicada'), card(1)));
    expect(element.querySelector('.portada h2')?.textContent).toBe('Recién publicada');
  });

  it('cada año del archivo tiene su enlace', async () => {
    const element = await render(HOME);
    expect([...element.querySelectorAll('.anios a')].map(a => a.getAttribute('href'))).toEqual(['/es/archive/2010', '/es/archive/2011']);
  });

  it('si WordPress falla ofrece reintentar en lugar de una página vacía', async () => {
    expect((await render(null, null)).textContent).toContain(es.notFound.retry);
  });
});
