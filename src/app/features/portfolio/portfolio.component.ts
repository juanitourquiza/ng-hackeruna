import { Component, signal, ChangeDetectionStrategy, inject } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { PROJECTS, Project, ProjectCategory } from '../../core/data/projects.data';
import { GoogleAnalyticsService } from '../../core/services/google-analytics.service';

type Filter = 'all' | ProjectCategory;

@Component({
  selector: 'app-portfolio',
  standalone: true,
  imports: [TranslocoModule],
  templateUrl: './portfolio.component.html',
  styleUrls: ['./portfolio.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortfolioComponent {
  protected analytics = inject(GoogleAnalyticsService);

  projects = signal<Project[]>(PROJECTS);
  selectedCategory = signal<Filter>('all');

  readonly filters: { key: Filter; labelKey: string }[] = [
    { key: 'all', labelKey: 'portfolio.allProjects' },
    { key: 'ai', labelKey: 'portfolio.ai' },
    { key: 'fullstack', labelKey: 'portfolio.fullstack' },
    { key: 'web', labelKey: 'portfolio.webDev' },
    { key: 'blockchain', labelKey: 'portfolio.blockchain' },
    { key: 'pwa', labelKey: 'portfolio.pwa' },
  ];

  selectCategory(category: Filter): void {
    this.selectedCategory.set(category);
  }

  get filteredProjects(): Project[] {
    const category = this.selectedCategory();
    if (category === 'all') return this.projects();
    return this.projects().filter((p) => p.category === category);
  }

  trackByProjectId(index: number, project: Project): number {
    return project.id;
  }
}
