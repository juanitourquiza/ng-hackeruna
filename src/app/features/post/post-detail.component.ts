import { isPlatformBrowser } from '@angular/common';
import { Component, PLATFORM_ID, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { DomSanitizer } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { map } from 'rxjs';
import { formatDate } from '../../core/content/text';
import { projectForArticle } from '../../core/data/projects.data';
import { SeoService } from '../../core/seo/seo.service';
import { SITE_URL, SeoLang, pageUrl } from '../../core/seo/site-url';
import { GoogleAnalyticsService } from '../../core/services/google-analytics.service';
import { LanguageService } from '../../core/services/language.service';
import { MetaTagsService } from '../../core/services/meta-tags.service';
import { SchemaService } from '../../core/services/schema.service';
import { WordpressApiService } from '../../core/services/wordpress-api.service';
import { GiscusCommentsComponent } from '../../shared/components/giscus-comments/giscus-comments.component';
import { NewsItemComponent } from '../../shared/components/news-item.component';
import { PictureComponent } from '../../shared/components/picture.component';
import { ReadDepthDirective } from '../../shared/directives/read-depth.directive';
import { NotFoundComponent } from '../not-found/not-found.component';
import { Article, ArticleResult } from './article.resolver';

const AUTHOR = 'Juan Urquiza';

@Component({
  selector: 'app-post-detail',
  imports: [RouterLink, TranslocoDirective, PictureComponent, NewsItemComponent, GiscusCommentsComponent, ReadDepthDirective, NotFoundComponent],
  templateUrl: './post-detail.component.html'
})
export class PostDetailComponent {
  private router = inject(Router);
  private seo = inject(SeoService);
  private meta = inject(MetaTagsService);
  private schema = inject(SchemaService);
  private sanitizer = inject(DomSanitizer);
  protected analytics = inject(GoogleAnalyticsService);
  protected lang = inject(LanguageService).currentLang;

  protected result = toSignal(inject(ActivatedRoute).data.pipe(map(data => data['article'] as ArticleResult)), { requireSync: true });
  readonly article = computed(() => {
    const result = this.result();
    return typeof result === 'string' ? null : result;
  });
  // El contenido lo escribe la redacción en WordPress e incluye vídeos incrustados.
  protected html = computed(() => this.sanitizer.bypassSecurityTrustHtml(this.article()?.html ?? ''));
  protected project = computed(() => {
    const { id, topics, title } = this.article()!;
    return projectForArticle(id, topics.map(({ slug }) => slug), title);
  });
  protected url = computed(() => pageUrl(this.lang(), `/post/${this.article()!.slug}`));
  protected share = computed(() => {
    const url = encodeURIComponent(this.url());
    const title = encodeURIComponent(this.article()!.title);
    return [
      { name: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${url}` },
      { name: 'WhatsApp', href: `https://wa.me/?text=${title}%20${url}` },
      { name: 'X', href: `https://twitter.com/intent/tweet?url=${url}&text=${title}` },
      { name: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${url}` }
    ];
  });
  protected copied = signal(false);
  protected formatDate = formatDate;

  constructor() {
    effect(() => {
      const page = this.seo.page();
      const article = this.article();
      if (page && article) this.updateMeta(page.lang, article);
    });

    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      const api = inject(WordpressApiService);
      let counted = 0;
      effect(() => {
        const id = this.article()?.id;
        // Cambiar de idioma no es otra lectura.
        if (!id || id === counted) return;
        counted = id;
        this.copied.set(false);
        api.countView(id).subscribe({ error: () => undefined });
      });
    }
  }

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.url());
      this.copied.set(true);
      this.analytics.trackShare('copy_link', 'article', this.url());
    } catch {
      // Sin permiso para el portapapeles: la dirección sigue en el navegador.
    }
  }

  /** Los enlaces internos del texto navegan sin recargar. */
  protected onContentClick(event: MouseEvent): void {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest('a');
    const href = link?.getAttribute('href');
    if (!href || link!.target === '_blank' || !/^\/(es|en)\//.test(href)) return;
    event.preventDefault();
    this.router.navigateByUrl(href);
  }

  private updateMeta(lang: SeoLang, article: Article): void {
    const path = `/post/${article.slug}`;
    const common = { title: article.title, description: article.description };
    this.meta.updateMetaTags({
      ...common,
      title: `${article.title} | Hackeruna`,
      lang,
      path,
      canonicalLang: article.textLang,
      languages: article.languages,
      image: article.picture?.src,
      imageWidth: article.picture?.width,
      imageHeight: article.picture?.height,
      type: 'article',
      author: AUTHOR,
      publishedTime: article.date,
      modifiedTime: article.modified,
      tags: article.topics.map(({ name }) => name)
    });
    this.schema.addArticleSchemas({
      ...common,
      lang: article.textLang,
      path,
      wordCount: article.words,
      faqs: article.faqs,
      image: article.picture?.src ?? `${SITE_URL}/assets/hackeruna.png`,
      authorName: AUTHOR,
      datePublished: article.date,
      dateModified: article.modified,
      categories: article.topics
    });
  }
}
