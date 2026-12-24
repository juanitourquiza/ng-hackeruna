import { describe, expect, it } from 'vitest';
import { cvssScore } from './content.mjs';
import { belongsInSitemap, buildSitemap, readPage } from './sitemap.mjs';

const post = (title, content = '', slug = 'seguridad-informatica') => ({
  title: { rendered: title }, excerpt: { rendered: '' }, content: { rendered: content },
  _embedded: { 'wp:term': [[{ slug }]] }
});

describe('cvssScore', () => {
  it('lee la gravedad y no la versión de la escala', () => {
    expect(cvssScore(post('Falla con CVSS 9.8'))).toBe('9.8');
    expect(cvssScore(post('Falla', '<p>CVSS v3.1: <b>9.1</b></p>'))).toBe('9.1');
    expect(cvssScore(post('Falla', 'Se mide con CVSS 3.1'))).toBeNull();
  });

  it('ignora noticias que no son de seguridad', () => {
    expect(cvssScore(post('Qué es CVSS 9.8', '', 'noticias'))).toBeNull();
  });
});

const html = (canonical, robots = 'index, follow') => `<html><head><title>T</title>
<link rel="canonical" href="${canonical}"><meta name="robots" content="${robots}">
<link rel="alternate" hreflang="en" href="https://hackeruna.com/en/a">
<meta property="article:modified_time" content="2026-12-22T10:00:00"></head><body><h1>a</h1></body></html>`;

describe('sitemap', () => {
  const url = 'https://hackeruna.com/es/a';

  it('incluye solo páginas indexables que son su propio canonical', () => {
    expect(belongsInSitemap(readPage(html(url)), url)).toBe(true);
    expect(belongsInSitemap(readPage(html(url, 'noindex, follow')), url)).toBe(false);
    expect(belongsInSitemap(readPage(html('https://hackeruna.com/es/otra')), url)).toBe(false);
  });

  it('declara fecha y versiones de idioma', () => {
    const xml = buildSitemap([{ url, ...readPage(html(url)) }]);
    expect(xml).toContain('<lastmod>2026-12-22T10:00:00</lastmod>');
    expect(xml).toContain('hreflang="en" href="https://hackeruna.com/en/a"');
  });
});
