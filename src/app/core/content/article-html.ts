import { SeoLang } from '../seo/site-url';
import { htmlToText } from './text';

export interface ArticleHtml {
  html: string;
  toc: Array<{ id: string; label: string }>;
  faqs: Array<{ question: string; answer: string }>;
}

const FAQ_TITLE = /preguntas frecuentes|frequently asked|\bfaqs?\b/i;
const HEADING = /^<h([2-4])\b[^>]*>([\s\S]*?)<\/h\1>/i;

const slugify = (text: string): string =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70) || 'seccion';

/**
 * Prepara el HTML de WordPress: índice, preguntas frecuentes plegables, enlaces internos con
 * idioma, tablas con scroll propio e imágenes diferidas. Trabaja con texto porque también
 * corre al generar las páginas, donde no hay DOM del navegador.
 */
export function prepareArticle(source: string, lang: SeoLang): ArticleHtml {
  const clean = source
    // Al insertarse en el navegador nunca se ejecutaban; en el HTML generado sí lo harían.
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<(\/?)h1\b/gi, '<$1h2')
    .replace(/<img\b(?![^>]*\bloading=)/gi, '<img loading="lazy"')
    .replace(/(src|href)="http:\/\/(backend\.)?hackeruna\.com/gi, '$1="https://$2hackeruna.com')
    .replace(/href="https:\/\/(?:www\.)?hackeruna\.com\/(?:(?:es|en)\/)?(?:post|\d{4}\/\d{2}\/\d{2})\/([^"/?#]+)\/?/gi, `href="/${lang}/post/$1`)
    .replace(/<table\b[\s\S]*?<\/table>/gi, table => `<div class="tabla" tabindex="0">${table}</div>`);

  const toc: ArticleHtml['toc'] = [];
  const faqs: ArticleHtml['faqs'] = [];
  const used = new Set<string>();
  let html = '';
  let inFaq = false;
  let faqOpen = false;
  const closeFaq = () => {
    if (faqOpen) html += '</div>';
    faqOpen = false;
  };

  for (const section of clean.split(/(?=<h[2-4]\b)/i)) {
    const heading = HEADING.exec(section);
    if (!heading) {
      html += section;
      continue;
    }
    const [tag, level, inner] = heading;
    const label = htmlToText(inner);
    const body = section.slice(tag.length);

    if (inFaq && /[?？]$/.test(label)) {
      if (!faqOpen) html += '<div class="faq">';
      faqOpen = true;
      html += `<details><summary><h3>${inner}</h3></summary><div class="resp">${body}</div></details>`;
      faqs.push({ question: label, answer: htmlToText(body) });
      continue;
    }

    closeFaq();
    inFaq = FAQ_TITLE.test(label);
    let id = slugify(label);
    for (let n = 2; used.has(id); n++) id = `${slugify(label)}-${n}`;
    used.add(id);
    if (level === '2') toc.push({ id, label });
    html += `<h${level} id="${id}">${inner}</h${level}>${body}`;
  }
  closeFaq();

  return { html, toc, faqs };
}
