import { Injectable, Inject, DOCUMENT } from '@angular/core';
import { SITE_URL, SeoLang, pageUrl } from '../seo/site-url';

export interface ArticleSchemaInput {
  lang: SeoLang;
  path: string;
  title: string;
  description: string;
  wordCount: number;
  faqs: Array<{ question: string; answer: string }>;
  image: string;
  authorName: string;
  datePublished: string;
  dateModified: string;
  categories: Array<{ name: string; slug: string }>;
}


/**
 * SchemaService - Servicio para AEO (Answer Engine Optimization)
 * Gestiona JSON-LD structured data para motores de búsqueda de IA
 * Compatible con: ChatGPT, Perplexity, Google SGE, Bing Copilot
 */
@Injectable({
  providedIn: 'root'
})
export class SchemaService {
  private schemaScriptId = 'structured-data-schema';

  constructor(@Inject(DOCUMENT) private document: Document) {}

  /**
   * Artículo y sus migas: Inicio → categoría → artículo
   */
  addArticleSchemas(article: ArticleSchemaInput): void {
    const url = pageUrl(article.lang, article.path);
    const [category] = article.categories;

    this.addMultipleSchemas([
      {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: article.title,
        description: article.description,
        image: article.image,
        datePublished: article.datePublished,
        dateModified: article.dateModified,
        author: {
          '@type': 'Person',
          name: article.authorName,
          url: pageUrl(article.lang, '/about'),
          image: `${SITE_URL}/assets/juan-urquiza.jpg`,
          sameAs: [
            'https://www.linkedin.com/in/juanitourquiza',
            'https://github.com/juanitourquiza',
            'https://juanitourquiza.github.io'
          ]
        },
        publisher: {
          '@type': 'Organization',
          name: 'Hackeruna',
          url: SITE_URL,
          logo: { '@type': 'ImageObject', url: `${SITE_URL}/assets/hackeruna.png` }
        },
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        keywords: article.categories.map(({ name }) => name).join(', '),
        inLanguage: article.lang,
        wordCount: article.wordCount
      },
      this.breadcrumbs([
        { name: article.lang === 'es' ? 'Inicio' : 'Home', url: pageUrl(article.lang) },
        ...(category ? [{ name: category.name, url: pageUrl(article.lang, `/category/${category.slug}`) }] : []),
        { name: article.title, url }
      ]),
      ...(article.faqs.length ? [this.faq(article.faqs)] : [])
    ]);
  }

  faq(faqs: Array<{ question: string; answer: string }>): object {
    return {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map(({ question, answer }) => ({
        '@type': 'Question',
        name: question,
        acceptedAnswer: { '@type': 'Answer', text: answer }
      }))
    };
  }

  /**
   * Schema para BreadcrumbList - Navegación
   */
  breadcrumbs(items: Array<{ name: string; url: string }>): object {
    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: items.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        item: item.url
      }))
    };
  }

  /** Migas de una página fija, desde la portada. */
  pageBreadcrumbs(lang: SeoLang, steps: Array<Record<SeoLang, string> & { path: string }>): object {
    return this.breadcrumbs([
      { name: lang === 'es' ? 'Inicio' : 'Home', url: pageUrl(lang) },
      ...steps.map(step => ({ name: step[lang], url: pageUrl(lang, step.path) }))
    ]);
  }

  /**
   * Remover schema del DOM
   */
  removeSchema(): void {
    const existingScript = this.document.getElementById(this.schemaScriptId);
    if (existingScript) {
      existingScript.remove();
    }
  }

  /**
   * Agregar múltiples schemas (JSON-LD array)
   */
  addMultipleSchemas(schemas: any[]): void {
    this.removeSchema();

    const script = this.document.createElement('script');
    script.type = 'application/ld+json';
    script.id = this.schemaScriptId;
    script.text = JSON.stringify(schemas).replace(/</g, '\\u003c');

    this.document.head.appendChild(script);
  }
}
