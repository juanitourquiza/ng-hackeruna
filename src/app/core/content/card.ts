import { WpMedia, WpPost } from '../models/wordpress.models';
import { SeoLang } from '../seo/site-url';
import { htmlToText } from './text';

export interface Topic { id: number; name: string; slug: string; count?: number }

export interface Picture { src: string; srcset: string; alt: string; width?: number; height?: number }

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

export function pictureOf(post: WpPost): Picture | undefined {
  const media: WpMedia | undefined = post._embedded?.['wp:featuredmedia']?.[0];
  if (!media?.source_url) return undefined;
  const { width, height, sizes = {} } = media.media_details ?? {};
  const srcset = ['medium', 'medium_large', 'large']
    .filter(size => sizes[size])
    .map(size => `${sizes[size].source_url} ${sizes[size].width}w`);
  if (width) srcset.push(`${media.source_url} ${width}w`);
  return { src: media.source_url, srcset: srcset.join(', '), alt: media.alt_text ?? '', width, height };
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
