/** Funciones puras de la descarga de contenido. */

const SIZES = ['medium', 'medium_large', 'large', 'full'];

/** Conserva solo lo que usan las páginas: viaja dentro de cada HTML generado. */
export function slimPost(post) {
  const media = post._embedded?.['wp:featuredmedia']?.[0];
  const terms = (post._embedded?.['wp:term']?.[0] ?? []).map(({ id, name, slug }) => ({ id, name, slug }));
  const author = post._embedded?.author?.[0];
  return {
    id: post.id,
    slug: post.slug,
    date: post.date,
    modified: post.modified,
    sticky: !!post.sticky,
    title: post.title,
    excerpt: { rendered: post.excerpt.rendered },
    content: { rendered: post.content.rendered },
    categories: post.categories,
    views: post.views ?? 0,
    _embedded: {
      ...(author ? { author: [{ id: author.id, name: author.name, slug: author.slug }] } : {}),
      ...(media?.source_url ? { 'wp:featuredmedia': [slimMedia(media)] } : {}),
      'wp:term': [terms]
    }
  };
}

function slimMedia({ source_url, alt_text, media_details: details }) {
  const sizes = Object.fromEntries(SIZES
    .filter(size => details?.sizes?.[size]?.source_url)
    .map(size => {
      const { width, height, filesize, source_url } = details.sizes[size];
      return [size, { width, height, filesize, source_url }];
    }));
  return { source_url, alt_text, media_details: { width: details?.width, height: details?.height, filesize: details?.filesize, sizes } };
}

/** Lo mínimo para una lista: el artículo sin cuerpo. */
export const toCard = ({ content, ...post }) => post;

const VERSIONS = new Set(['2.0', '3.0', '3.1', '4.0']);

/**
 * Gravedad CVSS de una noticia de seguridad: la del titular o la primera del texto.
 * Descarta los números de versión de la propia escala ("CVSS 3.1").
 */
export function cvssScore(post) {
  const isSecurity = post._embedded['wp:term'][0].some(({ slug }) => slug === 'seguridad-informatica')
    || /CVE-\d{4}-\d+/.test(post.title.rendered);
  if (!isSecurity) return null;

  const text = `${post.title.rendered} ${post.excerpt.rendered} ${post.content.rendered}`.replace(/<[^>]+>/g, '');
  for (const [, score] of text.matchAll(/CVSS\D{0,24}?(?:v?[234]\.[01]\D{1,16})?(\d{1,2}\.\d)(?!\d)/g)) {
    if (!VERSIONS.has(score) && Number(score) <= 10) return score;
  }
  return null;
}
