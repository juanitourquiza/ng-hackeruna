#!/usr/bin/env node
/**
 * Descarga el contenido de WordPress una sola vez para generar el sitio.
 *
 *   .content/index.json        artículos sin cuerpo, categorías y traducciones
 *   .content/posts/<slug>.json artículo completo
 *   .content/en/<slug>.json    traducción ya existente
 *   public/data/site.json      datos de la portada: archivo por año, seguridad y rescates
 *   public/data/en.json        titulares en inglés
 *
 * Reutiliza las traducciones de una descarga anterior si el artículo no cambió (`--full` las pide
 * todas de nuevo).
 *
 * Si algo falla, termina con error: es preferible no publicar a publicar incompleto.
 * El endpoint de traducción genera (y cobra) la que no existe, por eso solo se piden las que
 * `translations` declara hechas.
 */
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { cvssScore, slimPost, toCard } from './lib/content.mjs';

const API = process.env.WORDPRESS_API ?? 'https://backend.hackeruna.com/wp-json';
const CONCURRENCY = 4;
/** Resúmenes en inglés que caben en public/data/en.json: los de las listas recientes. */
const ENGLISH_EXCERPTS = 60;
const FULL = process.argv.includes('--full');
const FIELDS = 'id,slug,date,modified,title,excerpt,content,sticky,categories,views,_links,_embedded';

async function get(path, attempt = 1) {
  try {
    const response = await fetch(API + path, {
      headers: { 'user-agent': 'hackeruna-build' },
      signal: AbortSignal.timeout(60_000)
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return { body: await response.json(), headers: response.headers };
  } catch (error) {
    if (attempt >= 4) throw new Error(`${path}: ${error.message}`);
    await new Promise(resolve => setTimeout(resolve, 1000 * 2 ** attempt));
    return get(path, attempt + 1);
  }
}

async function eachLimit(items, task) {
  const queue = [...items];
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (queue.length) await task(queue.shift());
  }));
}

const save = (path, data) => writeFile(path, JSON.stringify(data));

async function fetchPosts() {
  const posts = [];
  let pages = 1;
  let total = 0;
  for (let page = 1; page <= pages; page++) {
    const { body, headers } = await get(`/wp/v2/posts?per_page=100&page=${page}&_embed=author,wp:featuredmedia,wp:term&_fields=${FIELDS}`);
    pages = Number(headers.get('x-wp-totalpages'));
    total = Number(headers.get('x-wp-total'));
    posts.push(...body.map(slimPost));
  }
  if (!total || posts.length !== total) throw new Error(`WordPress anuncia ${total} artículos y llegaron ${posts.length}`);
  return posts;
}

const start = Date.now();
await rm('.content/posts', { recursive: true, force: true });
await mkdir('.content/posts', { recursive: true });
await mkdir('.content/en', { recursive: true });
await mkdir('public/data', { recursive: true });

const posts = await fetchPosts();
const { body: categories } = await get('/wp/v2/categories?per_page=100&orderby=count&order=desc');
const { body: mostRead } = await get('/hackeruna/v1/most-read?limit=10');

const translations = new Map();
let reused = 0;
await eachLimit(posts, async post => {
  const file = `.content/en/${post.slug}.json`;
  const saved = FULL ? null : await readFile(file, 'utf8').then(JSON.parse, () => null);
  if (saved?.modified === post.modified) {
    translations.set(post.slug, saved);
    reused++;
    return;
  }
  const { body: status } = await get(`/hackeruna/v1/post/${post.id}/translations`);
  if (!status.available_languages?.includes('en')) return;
  const { body: { title, excerpt, content } } = await get(`/hackeruna/v1/post/${post.id}/translate/en`);
  if (!title || !content) return;
  const translation = { id: post.id, slug: post.slug, modified: post.modified, title, excerpt, content };
  translations.set(post.slug, translation);
  await save(file, translation);
});
for (const file of await readdir('.content/en')) {
  if (!translations.has(file.replace(/\.json$/, ''))) await rm(`.content/en/${file}`);
}

for (const post of posts) await save(`.content/posts/${post.slug}.json`, post);

const byId = new Map(posts.map(post => [post.id, post]));
const years = {};
for (const { date } of posts) years[date.slice(0, 4)] = (years[date.slice(0, 4)] ?? 0) + 1;

// La fecha de Ecuador, no la del servidor de CI.
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil' }).format(new Date());
const past = posts.filter(post => post.date.slice(0, 4) < today.slice(0, 4) && post._embedded['wp:featuredmedia']);
const sameDay = past.filter(post => post.date.slice(5, 10) === today.slice(5));
const old = past.filter(post => post.date < '2020');
const dayNumber = Math.floor(Date.parse(today) / 86_400_000);
const archive = old[dayNumber % old.length];

await save('public/data/site.json', {
  total: posts.length,
  years: Object.entries(years).map(([year, count]) => ({ year: Number(year), count })),
  security: posts
    .map(post => ({ card: toCard(post), score: cvssScore(post) }))
    .filter(({ score }) => score)
    .slice(0, 3)
    .map(({ card, score }) => ({ ...card, score })),
  onThisDay: sameDay[0] ? toCard(sameDay[0]) : null,
  archive: archive ? toCard(archive) : null,
  mostRead: mostRead.map(({ id }) => byId.get(id)).filter(Boolean).slice(0, 3).map(toCard)
});
await save('public/data/en.json', Object.fromEntries(posts
  .filter(({ slug }) => translations.has(slug))
  .map(({ slug }, index) => {
    const { title, excerpt } = translations.get(slug);
    return [slug, index < ENGLISH_EXCERPTS ? { title, excerpt } : { title }];
  })));
await save('.content/index.json', {
  posts: posts.map(({ content, ...post }) => post),
  categories: categories.map(({ id, slug, name, count, description }) => ({ id, slug, name, count, description })),
  mostRead,
  translated: [...translations.keys()]
});

console.log(`${posts.length} artículos, ${translations.size} en inglés (${reused} reutilizados), ${Math.round((Date.now() - start) / 1000)} s`);
