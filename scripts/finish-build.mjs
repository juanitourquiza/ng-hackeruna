#!/usr/bin/env node
/**
 * Revisa el sitio generado y escribe el sitemap. Se detiene si falta algún artículo o si alguna
 * página quedó sin contenido: así nunca se publica una versión incompleta.
 */
import { copyFile, readFile, readdir, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { belongsInSitemap, buildSitemap, readPage } from './lib/sitemap.mjs';

const SITE_URL = 'https://hackeruna.com';
const [{ outputPath }] = Object.values(JSON.parse(await readFile('angular.json', 'utf8')).projects)
  .map(project => project.architect.build.options);
const DIST = join(typeof outputPath === 'string' ? outputPath : outputPath.base, 'browser');

const index = JSON.parse(await readFile('.content/index.json', 'utf8'));
const files = (await readdir(DIST, { recursive: true })).filter(file => /^(es|en)(\/.*)?\/index\.html$/.test(file));

const pages = new Map();
for (const file of files) {
  const path = file.replace(/\/index\.html$/, '');
  pages.set(path, { url: `${SITE_URL}/${path}`, ...readPage(await readFile(join(DIST, file), 'utf8')) });
}

const problems = [];
const translated = new Set(index.translated);
for (const { slug } of index.posts) {
  for (const lang of ['es', 'en']) {
    const path = `${lang}/post/${slug}`;
    const page = pages.get(path);
    if (!page) problems.push(`falta ${path}`);
    else if (page.noindex) problems.push(`sin contenido: ${path}`);
    else if (page.canonical !== `${SITE_URL}/${lang === 'en' && !translated.has(slug) ? 'es' : lang}/post/${slug}`) {
      problems.push(`canonical incorrecto en ${path}: ${page.canonical}`);
    }
  }
}
for (const [path, page] of pages) {
  if (path.endsWith('/404')) {
    if (!page.noindex) problems.push(`${path} debe llevar noindex`);
  } else if (page.noindex || !page.canonical || !page.hasHeading) {
    problems.push(`página incompleta: ${path}`);
  }
}
for (const path of ['es', 'en', 'es/404', 'en/404']) if (!pages.has(path)) problems.push(`falta ${path}`);
if (problems.length) {
  console.error(`${problems.length} problemas:\n${problems.slice(0, 30).join('\n')}`);
  process.exit(1);
}

const entries = [...pages.values()].filter(page => belongsInSitemap(page, page.url));
await writeFile(join(DIST, 'sitemap.xml'), buildSitemap(entries));
// La portada vacía de la app: la usan la búsqueda y los artículos publicados después de generar el sitio.
await copyFile(join(DIST, 'index.csr.html'), join(DIST, 'index.html'));
console.log(`${pages.size} páginas, ${entries.length} en el sitemap (${relative('.', DIST)})`);
