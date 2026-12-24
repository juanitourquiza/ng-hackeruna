import { Component, OnInit, inject, input, signal, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoModule } from '@jsverse/transloco';
import { LanguageService } from '../../../core/services/language.service';
import { WordpressApiService } from '../../../core/services/wordpress-api.service';

interface Category {
  id: number;
  name: string;
  slug: string;
  count: number;
}

@Component({
  selector: 'app-category-filter',
  standalone: true,
  imports: [RouterLink, TranslocoModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mb-8">
      <div class="flex flex-wrap gap-3 items-center">
        <a
          *transloco="let t"
          [routerLink]="['/', lang()]"
          [attr.aria-current]="activeSlug() ? null : 'page'"
          class="category-btn px-4 py-2 text-sm font-medium rounded-full transition-all duration-200"
          [style.background-color]="!activeSlug() ? 'var(--accent-blue)' : 'var(--bg-tertiary)'"
          [style.color]="!activeSlug() ? 'white' : 'var(--text-secondary)'"
          >
          {{ t('home.allCategories') }}
        </a>
    
        @for (category of categories(); track trackByCategoryId($index, category)) {
          <a
            [routerLink]="['/', lang(), 'category', category.slug]"
            [attr.aria-current]="activeSlug() === category.slug ? 'page' : null"
            class="category-btn px-4 py-2 text-sm font-medium rounded-full transition-all duration-200 hover:scale-105"
            [style.background-color]="activeSlug() === category.slug ? 'var(--accent-blue)' : 'var(--bg-tertiary)'"
            [style.color]="activeSlug() === category.slug ? 'white' : 'var(--text-secondary)'"
            >
            {{ category.name }} <span class="ml-1 text-xs opacity-75">({{ category.count }})</span>
          </a>
        }
      </div>
    </div>
    `,
  styles: [`
    .category-btn {
      cursor: pointer;
      text-decoration: none;
      white-space: nowrap;
    }
    
    .category-btn:hover {
      opacity: 0.9;
    }

    .category-btn:active {
      transform: scale(0.98);
    }
  `]
})
export class CategoryFilterComponent implements OnInit {
  private wpApi = inject(WordpressApiService);

  categories = signal<Category[]>([]);
  /** Slug de la categoría de la página actual. */
  activeSlug = input<string | null>(null);
  readonly lang = inject(LanguageService).currentLang;

  ngOnInit(): void {
    this.loadCategories();
  }

  private loadCategories(): void {
    this.wpApi.getCategories().subscribe({
      next: (categories) => {
        // Filter out uncategorized and limit to top categories
        const filtered = categories
          .filter(cat => cat.slug !== 'uncategorized' && cat.count > 0)
          .slice(0, 8);
        this.categories.set(filtered);
      },
      error: (err) => {
        console.error('Error loading categories:', err);
      }
    });
  }

  // TrackBy function for optimized list rendering
  trackByCategoryId(index: number, category: Category): number {
    return category.id;
  }
}
