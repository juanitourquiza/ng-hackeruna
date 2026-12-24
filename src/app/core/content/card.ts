import { WpMedia, WpPost } from '../models/wordpress.models';
import { SeoLang } from '../seo/site-url';
import { htmlToText } from './text';

export interface Topic { id: number; name: string; slug: string; count?: number }

export interface ShareImage { image: string; imageWidth: number; imageHeight: number }

export interface Picture { src: string; srcset: string; alt: string; width?: number; height?: number; share?: ShareImage }

/** Una noticia en una lista. */
export interface Card {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  topic?: Topic;
  picture?: Picture;
}

/** Titulares en inglés, por slug. El resumen solo viene en los más recientes. */
export type EnglishTitles = Record<string, { title: string; excerpt?: string }>;

const ENGLISH_TOPICS: Record<string, string> = {
  'seguridad-informatica': 'Security', 'desarrollo-web': 'Web development', noticias: 'News', ia: 'AI',
  'inteligencia-artificial': 'Artificial intelligence', 'herramientas-utiles': 'Useful tools', opensource: 'Open source',
  redes: 'Networking', 'redes-sociales': 'Social media', 'bases-de-datos': 'Databases', movil: 'Mobile',
  repositorios: 'Repositories', navegadores: 'Browsers', tutoriales: 'Tutorials', 'tv-satelital': 'Satellite TV',
  virtualizacion: 'Virtualization', ventas: 'Sales'
};
/** Se aplican a casi todo: no dicen de qué trata una noticia. */
const GENERIC_TOPICS = new Set(['noticias', 'general', 'uncategorized']);

export const topicName = (topic: Topic, lang: SeoLang): string =>
  (lang === 'en' && ENGLISH_TOPICS[topic.slug]) || htmlToText(topic.name);

export function topicsOf(post: WpPost, lang: SeoLang): Topic[] {
  const topics = post._embedded?.['wp:term']?.[0] ?? [];
  return [...topics]
    .sort((a, b) => Number(GENERIC_TOPICS.has(a.slug)) - Number(GENERIC_TOPICS.has(b.slug)))
    .map(({ id, name, slug }) => ({ id, slug, name: topicName({ id, name, slug }, lang) }));
}

/** WhatsApp no muestra la vista previa si la imagen supera unos 600 KB o mide menos de 300 px. */
const SHARE_MAX_BYTES = 550_000;
const SHARE_MIN_WIDTH = 300;

/** La versión más grande que se puede compartir; ninguna si no hay una apta. */
function shareOf({ source_url, media_details: details }: WpMedia): ShareImage | undefined {
  if (!details?.width || /\.(avif|svg)$/i.test(source_url)) return undefined;
  const { large, medium_large, medium } = details.sizes ?? {};
  // Las imágenes antiguas no declaran su peso: las muy anchas suelen ser capturas pesadas.
  const fits = (size: { width: number; filesize?: number }) =>
    size.width >= SHARE_MIN_WIDTH && (size.filesize ? size.filesize <= SHARE_MAX_BYTES : size.width <= 1600);
  const size = [{ ...details, source_url }, large, medium_large, medium].find(option => option && fits(option));
  return size && { image: size.source_url, imageWidth: size.width, imageHeight: size.height };
}

export function pictureOf(post: WpPost): Picture | undefined {
  const media: WpMedia | undefined = post._embedded?.['wp:featuredmedia']?.[0];
  if (!media?.source_url) return undefined;
  const { width, height, sizes = {} } = media.media_details ?? {};
  const srcset = ['medium', 'medium_large', 'large']
    .filter(size => sizes[size])
    .map(size => `${sizes[size].source_url} ${sizes[size].width}w`);
  if (width) srcset.push(`${media.source_url} ${width}w`);
  return { src: media.source_url, srcset: srcset.join(', '), alt: media.alt_text ?? '', width, height, share: shareOf(media) };
}

export function toCard(post: WpPost, lang: SeoLang, english: EnglishTitles = {}): Card {
  const translated = lang === 'en' ? english[post.slug] : undefined;
  return {
    id: post.id,
    slug: post.slug,
    title: htmlToText(translated?.title ?? post.title.rendered),
    // Un resumen en español bajo un titular en inglés confunde: mejor ninguno.
    excerpt: htmlToText(translated ? translated.excerpt : post.excerpt?.rendered).replace(/\s*\[…\]$/, '…'),
    date: post.date,
    topic: topicsOf(post, lang)[0],
    picture: pictureOf(post)
  };
}
