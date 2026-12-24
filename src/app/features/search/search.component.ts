import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';

import { ActivatedRoute } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { GoogleAnalyticsService } from '../../core/services/google-analytics.service';
import { WordpressApiService } from '../../core/services/wordpress-api.service';
import { WpPost } from '../../core/models/wordpress.models';
import { PostCardComponent } from '../../shared/components/post-card/post-card.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [TranslocoModule, PostCardComponent, LoadingSpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main *transloco="let t" class="py-10 lg:py-14">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 class="text-4xl lg:text-5xl font-bold text-text-light-primary dark:text-text-dark-primary mb-3">
          {{ t('search.title') }}
        </h1>
        @if (searchQuery()) {
          <p class="text-lg text-text-light-secondary dark:text-text-dark-secondary mb-10">
            {{ t('search.resultsFor') }} "{{ searchQuery() }}"
          </p>
        }
    
        @if (loading()) {
          <app-loading-spinner></app-loading-spinner>
        }
    
        @if (error()) {
          <div class="bg-red-100 dark:bg-red-900 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-200 px-4 py-3 rounded mb-8">
            {{ t('common.error') }}
          </div>
        }
    
        @if (!loading() && !error() && results().length === 0) {
          <div class="text-center py-12 text-text-light-secondary dark:text-text-dark-secondary">
            {{ t('search.noResults') }}
          </div>
        }
    
        @if (!loading()) {
          <div class="space-y-12">
            @for (post of results(); track trackByPostId($index, post)) {
              <app-post-card [post]="post"></app-post-card>
            }
          </div>
        }
      </div>
    </main>
    `
})
export class SearchComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private wpApi = inject(WordpressApiService);
  private analytics = inject(GoogleAnalyticsService);

  searchQuery = signal<string>('');
  results = signal<WpPost[]>([]);
  loading = signal(true);
  error = signal(false);

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      const query = params['q'];
      if (query) {
        this.searchQuery.set(query);
        this.performSearch(query);
      } else {
        this.searchQuery.set('');
        this.results.set([]);
        this.loading.set(false);
      }
    });
  }

  private performSearch(query: string): void {
    this.loading.set(true);
    this.error.set(false);

    this.wpApi.searchPosts(query).subscribe({
      next: (response) => {
        this.results.set(response.data);
        this.loading.set(false);
        this.analytics.trackSearch(query, response.total);
      },
      error: (err) => {
        console.error('Error searching posts:', err);
        this.error.set(true);
        this.loading.set(false);
      }
    });
  }

  // TrackBy function for optimized list rendering
  trackByPostId(index: number, post: WpPost): number {
    return post.id;
  }
}
