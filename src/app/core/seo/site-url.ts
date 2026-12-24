export type SeoLang = 'es' | 'en';

export const SITE_URL = 'https://hackeruna.com';

export const isSeoLang = (value: string | undefined): value is SeoLang =>
  value === 'es' || value === 'en';

/** URL pública de una página. `path` va sin idioma: `/post/x`, o vacío para la portada. */
export const pageUrl = (lang: SeoLang, path = ''): string =>
  `${SITE_URL}/${lang}${path === '/' ? '' : path}`;

/** Separa una URL del router en ruta completa, idioma y ruta sin idioma. */
export function splitUrl(url: string): { pathname: string; lang: SeoLang; path: string } {
  const pathname = url.split(/[?#]/)[0];
  const [first, ...rest] = pathname.split('/').filter(Boolean);
  return isSeoLang(first)
    ? { pathname, lang: first, path: rest.length ? `/${rest.join('/')}` : '' }
    : { pathname, lang: 'es', path: pathname === '/' ? '' : pathname };
}
