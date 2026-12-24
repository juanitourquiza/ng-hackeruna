import { Component, DestroyRef, OnInit, effect, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { map, of, switchMap, take } from 'rxjs';
import { ActivatedRoute } from '@angular/router';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { WordpressApiService } from '../../core/services/wordpress-api.service';
import { MetaTagsService } from '../../core/services/meta-tags.service';
import { SchemaService } from '../../core/services/schema.service';
import { SeoService } from '../../core/seo/seo.service';
import { SeoLang, pageUrl } from '../../core/seo/site-url';
import { WpCategory, WpPost } from '../../core/models/wordpress.models';
import { LanguageService } from '../../core/services/language.service';
import { PostCardComponent } from '../../shared/components/post-card/post-card.component';
import { TrendingSidebarComponent } from '../../shared/components/trending-sidebar/trending-sidebar.component';
import { CategoryFilterComponent } from '../../shared/components/category-filter/category-filter.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader/skeleton-loader.component';
import { FeaturedProjectsComponent } from '../../shared/components/featured-projects/featured-projects.component';
import { PopularTutorialsComponent } from '../../shared/components/popular-tutorials/popular-tutorials.component';
import { TechStackComponent } from '../../shared/components/tech-stack/tech-stack.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    TranslocoModule,
    PostCardComponent,
    TrendingSidebarComponent,
    CategoryFilterComponent,
    SkeletonLoaderComponent,
    FeaturedProjectsComponent,
    PopularTutorialsComponent,
    TechStackComponent
],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HomeComponent implements OnInit {
  private wpApi = inject(WordpressApiService);
  private route = inject(ActivatedRoute);
  private transloco = inject(TranslocoService);
  private metaTags = inject(MetaTagsService);
  private schema = inject(SchemaService);
  private seo = inject(SeoService);
  private destroyRef = inject(DestroyRef);
  readonly languageService = inject(LanguageService);

  get currentLang() {
    return this.languageService.currentLang();
  }

  // Using signals for reactive state management
  featuredPost = signal<WpPost | null>(null);
  recentPosts = signal<WpPost[]>([]);
  loading = signal(true);
  loadingMore = signal(false);
  error = signal<string | null>(null);

  // Pagination
  currentPage = signal(1);
  totalPages = signal(1);
  postsPerPage = 6;
  hasMorePosts = signal(true);

  // Category filter
  category = signal<WpCategory | null>(null);
  /** Categoría pedida en la URL que no existe en WordPress. */
  private missingCategory = signal<string | null>(null);

  constructor() {
    effect(onCleanup => {
      const page = this.seo.page();
      const category = this.category();
      const missing = this.missingCategory();
      if (!page || (!category && !missing)) return;

      // Los textos del idioma pueden no haber llegado aún.
      const texts = this.transloco.load(page.lang).pipe(take(1))
        .subscribe(() => this.updateCategoryMeta(page.lang, category, missing));
      onCleanup(() => texts.unsubscribe());
    });
  }

  ngOnInit(): void {
    this.route.paramMap.pipe(
      switchMap(params => {
        const slug = params.get('slug');
        this.loading.set(true);
        this.error.set(null);
        this.category.set(null);
        this.missingCategory.set(null);
        return slug
          ? this.wpApi.getCategoryBySlug(slug).pipe(map(category => ({ slug, category })))
          : of({ slug, category: undefined });
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: ({ slug, category }) => {
        if (slug && !category) {
          this.missingCategory.set(slug);
          this.recentPosts.set([]);
          this.showError('home.categoryNotFound');
          return;
        }
        this.category.set(category ?? null);
        this.loadHomeData();
      },
      error: () => this.showError('common.error')
    });
  }

  private showError(key: string): void {
    this.transloco.selectTranslate(key).pipe(take(1)).subscribe(message => {
      this.error.set(message);
      this.loading.set(false);
    });
  }

  private updateCategoryMeta(lang: SeoLang, category: WpCategory | null, missing: string | null): void {
    if (!category) {
      const title = this.transloco.translate('home.categoryNotFound', {}, lang);
      this.metaTags.updateMetaTags({
        title: `${title} | Hackeruna`, description: title, lang, path: `/category/${missing}`, noindex: true
      });
      return;
    }

    const path = `/category/${category.slug}`;
    const params = { name: category.name };
    this.metaTags.updateMetaTags({
      title: this.transloco.translate('seo.category.title', params, lang),
      description: category.description || this.transloco.translate('seo.category.description', params, lang),
      lang,
      path
    });
    this.schema.addMultipleSchemas([
      this.schema.breadcrumbs([
        { name: this.transloco.translate('nav.home', {}, lang), url: pageUrl(lang) },
        { name: category.name, url: pageUrl(lang, path) }
      ])
    ]);
  }

  private loadHomeData(): void {
    this.loading.set(true);
    this.error.set(null);
    this.currentPage.set(1); // Reset page when loading new data

    const categoryId = this.category()?.id;

    // Load featured post (only if no category filter)
    if (!categoryId) {
      this.wpApi.getFeaturedPosts(1).subscribe({
        next: (posts) => {
          if (posts && posts.length > 0) {
            this.featuredPost.set(posts[0]);
          } else {
            // If no featured post, get the most recent one
            this.wpApi.getPosts(1, 1).subscribe({
              next: (response) => {
                if (response.data.length > 0) {
                  this.featuredPost.set(response.data[0]);
                }
              }
            });
          }
        },
        error: (err) => {
          console.error('Error loading featured post:', err);
          this.error.set('Error al cargar el artículo destacado');
        }
      });
    } else {
      // Clear featured post when filtering by category
      this.featuredPost.set(null);
    }

    // Load recent posts with category filter
    this.wpApi.getPosts(1, this.postsPerPage, categoryId).subscribe({
      next: (response) => {
        this.recentPosts.set(response.data);
        this.totalPages.set(response.totalPages);
        this.hasMorePosts.set(this.currentPage() < response.totalPages);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error loading recent posts:', err);
        this.error.set('Error al cargar los artículos recientes');
        this.loading.set(false);
      }
    });
  }

  loadMorePosts(): void {
    if (this.loadingMore() || !this.hasMorePosts()) {
      return;
    }

    this.loadingMore.set(true);
    const nextPage = this.currentPage() + 1;
    const categoryId = this.category()?.id;

    this.wpApi.getPosts(nextPage, this.postsPerPage, categoryId).subscribe({
      next: (response) => {
        // Append new posts to existing ones
        this.recentPosts.update(posts => [...posts, ...response.data]);
        this.currentPage.set(nextPage);
        this.hasMorePosts.set(nextPage < response.totalPages);
        this.loadingMore.set(false);
      },
      error: (err) => {
        console.error('Error loading more posts:', err);
        this.loadingMore.set(false);
      }
    });
  }

  // TrackBy function for optimized list rendering
  trackByPostId(index: number, post: WpPost): number {
    return post.id;
  }
}
