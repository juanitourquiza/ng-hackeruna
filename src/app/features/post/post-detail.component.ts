import { Component, inject, signal, computed, effect } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { TranslocoService } from '@jsverse/transloco';
import { Observable, catchError, combineLatest, distinctUntilChanged, map, of, switchMap, take, tap } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { WordpressApiService, TranslatedPost } from '../../core/services/wordpress-api.service';
import { LanguageService } from '../../core/services/language.service';
import { WpPost } from '../../core/models/wordpress.models';
import { RelatedPostsComponent } from '../../shared/components/related-posts/related-posts.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader/skeleton-loader.component';
import { SocialShareComponent } from '../../shared/components/social-share/social-share.component';
import { GiscusCommentsComponent } from '../../shared/components/giscus-comments/giscus-comments.component';
import { ArticleShareRailComponent } from '../../shared/components/article-share-rail/article-share-rail.component';
import { MetaTagsService } from '../../core/services/meta-tags.service';
import { SchemaService } from '../../core/services/schema.service';
import { SeoService } from '../../core/seo/seo.service';
import { SeoLang } from '../../core/seo/site-url';
import { ReadDepthDirective } from '../../shared/directives/read-depth.directive';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-post-detail',
  standalone: true,
  imports: [RouterLink, RelatedPostsComponent, SkeletonLoaderComponent, SocialShareComponent, GiscusCommentsComponent, ArticleShareRailComponent, ReadDepthDirective],
  templateUrl: './post-detail.component.html',
  styleUrls: ['./post-detail.component.scss']
})
export class PostDetailComponent {
  private route = inject(ActivatedRoute);
  private wpApi = inject(WordpressApiService);
  private metaTagsService = inject(MetaTagsService);
  private schemaService = inject(SchemaService);
  private http = inject(HttpClient);
  private sanitizer = inject(DomSanitizer);
  private languageService = inject(LanguageService);
  private transloco = inject(TranslocoService);
  private seo = inject(SeoService);

  /** Idiomas publicados de este artículo, para hreflang. */
  private languages = signal<SeoLang[]>(['es']);
  private slug = signal('');

  get currentLang() {
    return this.languageService.currentLang();
  }

  post = signal<WpPost | null>(null);
  translatedContent = signal<TranslatedPost | null>(null);
  isTranslated = signal(false);
  loading = signal(true);
  error = signal<string | null>(null);
  mostRead = signal<WpPost[]>([]);

  constructor() {
    combineLatest([
      this.route.params.pipe(map(params => params['slug'] as string), distinctUntilChanged()),
      toObservable(this.languageService.currentLang)
    ]).pipe(
      switchMap(([slug, lang]) => this.load(slug, lang)),
      takeUntilDestroyed()
    ).subscribe();

    effect(() => this.updateMeta());
  }

  private load(slug: string, lang: SeoLang): Observable<unknown> {
    this.slug.set(slug);
    this.loading.set(true);
    this.error.set(null);
    this.isTranslated.set(false);
    this.translatedContent.set(null);

    // Al cambiar solo de idioma el artículo ya está cargado y su vista, contada.
    const loaded = this.post();
    const post$: Observable<WpPost | undefined> = loaded?.slug === slug
      ? of(loaded)
      : this.wpApi.getPostBySlug(slug).pipe(tap(post => this.onPostLoaded(post)));

    return post$.pipe(
      switchMap(post => (post && lang === 'en' ? this.loadTranslation(slug) : of(null))),
      tap(() => {
        if (this.post()) this.loading.set(false);
        else this.showError('post.notFound');
      }),
      catchError(err => {
        console.error('Error loading post:', err);
        this.showError('post.loadError');
        return of(null);
      })
    );
  }

  private showError(key: string): void {
    this.transloco.selectTranslate(key).pipe(take(1)).subscribe(message => {
      this.error.set(message);
      this.loading.set(false);
    });
  }

  private onPostLoaded(post: WpPost | undefined): void {
    this.post.set(post ?? null);
    this.languages.set(['es']);
    if (!post) return;

    this.loadMostRead(post.id);
    this.incrementViewCount(post.id);
    this.wpApi.getTranslationStatus(post.id).pipe(catchError(() => of(null))).subscribe(status => {
      if (status?.available_languages.includes('en') && this.post()?.id === post.id) {
        this.languages.set(['es', 'en']);
      }
    });
  }

  private loadTranslation(slug: string): Observable<TranslatedPost | null> {
    return this.wpApi.getTranslatedPostBySlug(slug, 'en').pipe(
      tap(translated => {
        this.translatedContent.set(translated);
        this.isTranslated.set(true);
        this.languages.set(['es', 'en']);
      }),
      // Sin traducción se muestra el original.
      catchError(() => of(null))
    );
  }

  private loadMostRead(currentPostId: number): void {
    this.wpApi.getMostReadPosts(5).subscribe({
      next: (posts) => {
        this.mostRead.set(
          posts.filter(post => post.id !== currentPostId).slice(0, 3)
        );
      },
      error: () => this.mostRead.set([])
    });
  }

  private incrementViewCount(postId: number): void {
    // Llamar al endpoint de WordPress para incrementar el contador
    const url = `${environment.wordpressApiUrl.replace('/wp/v2', '')}/hackeruna/v1/view/${postId}`;

    this.http.post(url, {}).subscribe({
      error: (err) => {
        console.error('❌ Error al contar vista:', err);
      }
    });
  }

  private updateMeta(): void {
    const page = this.seo.page();
    if (!page || this.loading()) return;

    const { lang } = page;
    const post = this.post();
    const path = `/post/${this.slug()}`;
    if (!post) {
      const title = this.error() ?? '';
      this.metaTagsService.updateMetaTags({
        title: `${title} | Hackeruna`, description: title, lang, path, noindex: true
      });
      return;
    }

    const translated = this.translatedContent();
    const media = post._embedded?.['wp:featuredmedia']?.[0];
    const title = this.stripHtml(translated?.title ?? post.title.rendered);
    const description = this.stripHtml(translated?.excerpt ?? post.excerpt?.rendered ?? '').trim();
    const authorName = post._embedded?.author?.[0]?.name || 'Juan Urquiza';
    // Sin traducción, la página en inglés muestra el texto original.
    const contentLang: SeoLang = translated ? 'en' : 'es';

    this.metaTagsService.updateMetaTags({
      title: `${title} | Hackeruna`,
      description,
      lang,
      path,
      canonicalLang: contentLang,
      languages: this.languages(),
      image: this.featuredImage,
      imageWidth: media?.media_details?.width,
      imageHeight: media?.media_details?.height,
      type: 'article',
      author: authorName,
      publishedTime: post.date,
      modifiedTime: post.modified,
      tags: this.categories.map(category => category.name)
    });

    this.schemaService.addArticleSchemas({
      lang: contentLang,
      path,
      title,
      description,
      body: this.stripHtml(translated?.content ?? post.content?.rendered ?? ''),
      image: this.featuredImage,
      authorName,
      datePublished: post.date,
      dateModified: post.modified,
      categories: this.categories
    });
  }

  stripHtml(html: string): string {
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
  }

  // Computed signal for sanitized content (allows iframes)
  // Prefers translated content when available
  safeContent = computed<SafeHtml>(() => {
    const translated = this.translatedContent();
    if (translated?.content) {
      return this.sanitizer.bypassSecurityTrustHtml(translated.content);
    }
    const post = this.post();
    if (!post?.content?.rendered) return '';
    return this.sanitizer.bypassSecurityTrustHtml(post.content.rendered);
  });

  // Display title - prefers translated title
  displayTitle = computed(() => {
    const translated = this.translatedContent();
    if (translated?.title) {
      return translated.title;
    }
    return this.stripHtml(this.post()?.title?.rendered || '');
  });

  get featuredImage(): string {
    return this.post()?._embedded?.['wp:featuredmedia']?.[0]?.source_url ||
      'https://backend.hackeruna.com/wp-content/themes/magazinebook/img/default-bg-img.png';
  }

  get shareUrl(): string {
    const post = this.post();
    return post
      ? `https://hackeruna.com/${this.currentLang}/post/${post.slug}`
      : 'https://hackeruna.com';
  }

  get authorInitials(): string {
    const initials = this.authorName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(word => word.charAt(0).toUpperCase())
      .join('');

    return initials || 'HA';
  }

  get authorName(): string {
    return this.post()?._embedded?.author?.[0]?.name || 'Anonymous';
  }

  get categoryName(): string {
    const categories = this.post()?._embedded?.['wp:term']?.[0];
    return categories?.[0]?.name || 'Uncategorized';
  }

  get categories(): Array<{ id: number; name: string; slug: string }> {
    const categories = this.post()?._embedded?.['wp:term']?.[0];
    return categories || [];
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  get postViews(): number {
    const post = this.post();
    if (!post) return 0;

    // Intentar diferentes nombres de campo del plugin
    return post.views ||
      post.post_views ||
      post.post_views_count ||
      0;
  }

  formatViews(views: number): string {
    if (views >= 1000000) {
      return `${(views / 1000000).toFixed(1)}M`;
    } else if (views >= 1000) {
      return `${(views / 1000).toFixed(1)}K`;
    }
    return views.toString();
  }
}
