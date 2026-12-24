import { SeoLang } from '../seo/site-url';

const ENTITIES: Record<string, string> = {
  nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", hellip: '…', ndash: '–', mdash: '—',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»', iquest: '¿', iexcl: '¡',
  aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', uuml: 'ü',
  Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ'
};

/** Texto plano de un HTML de WordPress. Sin DOM, para que dé lo mismo en servidor y navegador. */
export function htmlToText(html = ''): string {
  return html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/?(p|div|li|ul|ol|h\d|br|tr|td|th|pre|blockquote)\b[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (match, dec, hex, name) =>
      dec ? String.fromCodePoint(Number(dec)) : hex ? String.fromCodePoint(parseInt(hex, 16)) : ENTITIES[name] ?? match)
    .replace(/\s+/g, ' ')
    .trim();
}

const FORMATS = {
  short: { day: 'numeric', month: 'short' },
  month: { month: 'short', year: 'numeric' },
  long: { day: 'numeric', month: 'long', year: 'numeric' }
} satisfies Record<string, Intl.DateTimeFormatOptions>;

const locale = (lang: SeoLang) => (lang === 'es' ? 'es-EC' : 'en-US');

/** Fecha de WordPress, sin zona horaria: se lee y se escribe en UTC para que no cambie de día. */
export const formatDate = (iso: string, lang: SeoLang, style: keyof typeof FORMATS): string =>
  new Intl.DateTimeFormat(locale(lang), { ...FORMATS[style], timeZone: 'UTC' })
    .format(new Date(`${iso.slice(0, 19)}Z`))
    .replace('.', '');

/** Hoy en Ecuador, con la primera letra en mayúscula. */
export function todayInEcuador(lang: SeoLang, now = new Date()): string {
  const text = new Intl.DateTimeFormat(locale(lang), {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Guayaquil'
  }).format(now).replace(',', lang === 'es' ? '' : ',');
  return text.charAt(0).toUpperCase() + text.slice(1);
}
