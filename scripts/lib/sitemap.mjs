/** Funciones puras para leer el HTML generado y construir el sitemap. */

const tag = (html, pattern) => pattern.exec(html)?.[1];

const decode = text => text?.replace(/&amp;/g, '&');

/** Metadatos de una página generada. */
export function readPage(html) {
  const head = html.slice(0, html.indexOf('</head>'));
  return {
    canonical: decode(tag(head, /<link rel="canonical" href="([^"]+)"/)),
    noindex: /<meta name="robots" content="[^"]*noindex/.test(head),
    modified: tag(head, /<meta property="article:modified_time" content="([^"]+)"/),
    alternates: [...head.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)]
      .map(([, lang, href]) => ({ lang, href: decode(href) })),
    title: tag(head, /<title>([^<]*)<\/title>/),
    hasHeading: /<h1[\s>]/.test(html)
  };
}

/** Solo entra la página indexable que es su propia versión canónica. */
export const belongsInSitemap = (page, url) => !page.noindex && page.canonical === url;

const escape = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function buildSitemap(entries) {
  const urls = [...entries]
    .sort((a, b) => a.url.localeCompare(b.url))
    .map(({ url, modified, alternates }) => [
      '  <url>',
      `    <loc>${escape(url)}</loc>`,
      ...(modified ? [`    <lastmod>${modified}</lastmod>`] : []),
      ...alternates.map(({ lang, href }) => `    <xhtml:link rel="alternate" hreflang="${lang}" href="${escape(href)}"/>`),
      '  </url>'
    ].join('\n'));
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`;
}
