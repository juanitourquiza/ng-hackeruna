import { describe, expect, it } from 'vitest';
import { WpPost } from '../models/wordpress.models';
import { prepareArticle } from './article-html';
import { toCard } from './card';
import { formatDate, htmlToText, todayInEcuador } from './text';

const POST = {
  id: 7, slug: 'git', date: '2026-12-22T23:30:00', modified: '2026-12-22T23:30:00',
  title: { rendered: 'Git &#8211; rápido &amp; simple' }, excerpt: { rendered: '<p>Un resumen [&hellip;]</p>' },
  content: { rendered: '' },
  _embedded: {
    'wp:term': [[{ id: 1, name: 'Noticias', slug: 'noticias' }, { id: 2, name: 'Desarrollo web', slug: 'desarrollo-web' }]],
    'wp:featuredmedia': [{
      source_url: 'https://x/full.png', alt_text: 'Captura',
      media_details: { width: 1200, height: 630, sizes: { medium: { width: 300, source_url: 'https://x/300.png' } } }
    }]
  }
} as unknown as WpPost;

describe('Texto', () => {
  it('quita etiquetas y traduce entidades', () => {
    expect(htmlToText('<p>Uno</p><p>Dos &amp; tres&#8230;</p><script>no</script>')).toBe('Uno Dos & tres…');
  });

  it('la fecha no cambia de día por la zona horaria', () => {
    expect(formatDate('2026-12-22T23:30:00', 'es', 'long')).toBe('22 de diciembre de 2026');
  });

  it('hoy es la fecha de Ecuador, no la del servidor', () => {
    expect(todayInEcuador('es', new Date('2026-12-24T03:00:00Z'))).toContain('23 de diciembre');
  });
});

describe('Tarjeta de noticia', () => {
  it('muestra el tema concreto antes que "Noticias"', () => {
    expect(toCard(POST, 'es').topic?.slug).toBe('desarrollo-web');
    expect(toCard(POST, 'en').topic?.name).toBe('Web development');
  });

  it('ofrece la imagen en varios tamaños', () => {
    expect(toCard(POST, 'es').picture?.srcset).toBe('https://x/300.png 300w, https://x/full.png 1200w');
  });

  it('comparte la versión más grande que admite WhatsApp', () => {
    const share = (details: object, source_url = 'https://x/full.png') => toCard({
      ...POST, _embedded: { 'wp:featuredmedia': [{ source_url, media_details: details }] }
    } as unknown as WpPost, 'es').picture?.share?.image;
    const large = { width: 1024, height: 538, source_url: 'https://x/1024.png' };
    const sizes = { large: { ...large, filesize: 40_000 }, medium_large: { ...large, width: 768, filesize: 30_000, source_url: 'https://x/768.png' } };

    expect(share({ width: 1200, height: 630, filesize: 90_000, sizes })).toBe('https://x/full.png');
    expect(share({ width: 1200, height: 630, filesize: 3_000_000, sizes })).toBe('https://x/1024.png');
    expect(share({ width: 1200, height: 630, filesize: 3_000_000, sizes: { ...sizes, large: { ...large, filesize: 700_000 } } })).toBe('https://x/768.png');
    expect(share({ width: 2380, height: 1194, sizes: { large } })).toBe('https://x/1024.png');
    expect(share({ width: 261, height: 285, sizes: {} })).toBeUndefined();
    expect(share({ width: 1200, height: 630, sizes: {} }, 'https://x/full.avif')).toBeUndefined();
  });

  it('con titular en inglés no deja el resumen en español', () => {
    const card = toCard(POST, 'en', { git: { title: 'Git, fast' } });
    expect([card.title, card.excerpt]).toEqual(['Git, fast', '']);
  });
});

describe('Cuerpo del artículo', () => {
  it('arma el índice con anclas únicas', () => {
    const { toc, html } = prepareArticle('<h2>Instalación</h2><p>a</p><h2>Instalación</h2><p>b</p>', 'es');
    expect(toc.map(({ id }) => id)).toEqual(['instalacion', 'instalacion-2']);
    expect(html).toContain('<h2 id="instalacion-2">');
  });

  it('convierte las preguntas frecuentes en plegables y las entrega para el schema', () => {
    const { faqs, html, toc } = prepareArticle(
      '<h2>Preguntas frecuentes</h2><h3>¿Es gratis?</h3><p>Sí.</p><h2>Fuentes</h2><p>x</p>', 'es');
    expect(faqs).toEqual([{ question: '¿Es gratis?', answer: 'Sí.' }]);
    expect(html).toContain('</details></div><h2 id="fuentes">');
    expect(toc.length).toBe(2);
  });

  it('una pregunta fuera de esa sección sigue siendo un título normal', () => {
    expect(prepareArticle('<h2>¿Por qué importa?</h2><p>x</p>', 'es').faqs).toEqual([]);
  });

  it('los enlaces a artículos propios quedan internos y con idioma', () => {
    const { html } = prepareArticle(
      '<a href="https://hackeruna.com/2011/05/03/viejo/">a</a><a href="http://hackeruna.com/es/post/otro">b</a>', 'en');
    expect(html).toContain('href="/en/post/viejo"');
    expect(html).toContain('href="/en/post/otro"');
  });

  it('elimina los scripts', () => {
    expect(prepareArticle('<p>a</p><script>alert(1)</script>', 'es').html).toBe('<p>a</p>');
  });
});
