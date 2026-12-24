import { Component, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { map } from 'rxjs';
import { OWN_PROJECTS, PROJECTS, projectBySlug } from '../../core/data/projects.data';
import { SeoService } from '../../core/seo/seo.service';
import { SITE_URL, pageUrl } from '../../core/seo/site-url';
import { GoogleAnalyticsService } from '../../core/services/google-analytics.service';
import { LanguageService } from '../../core/services/language.service';
import { MetaTagsService } from '../../core/services/meta-tags.service';
import { SchemaService } from '../../core/services/schema.service';
import { CtaComponent } from '../../shared/components/cta.component';
import { ProjectCardComponent } from '../../shared/components/project-card.component';

const APP_CATEGORY: Record<string, string> = { pulsai: 'HealthApplication', shipframe: 'DeveloperApplication' };

@Component({
  selector: 'app-case',
  imports: [RouterLink, TranslocoDirective, CtaComponent, ProjectCardComponent],
  templateUrl: './case.component.html'
})
export class CaseComponent {
  protected analytics = inject(GoogleAnalyticsService);
  protected lang = inject(LanguageService).currentLang;
  protected total = PROJECTS.length;
  // La ruta solo coincide con proyectos que existen.
  protected project = toSignal(inject(ActivatedRoute).paramMap.pipe(map(params => projectBySlug(params.get('slug')!)!)), { requireSync: true });
  protected study = computed(() => this.project().own?.[this.lang()]);
  protected more = computed(() => OWN_PROJECTS.filter(({ id }) => id !== this.project().id).slice(0, 3));

  constructor() {
    const seo = inject(SeoService);
    const meta = inject(MetaTagsService);
    const schema = inject(SchemaService);
    effect(() => {
      const page = seo.page();
      if (!page) return;
      const project = this.project();
      const { lang } = page;
      const path = `/portfolio/${project.slug}`;
      const image = project.own && SITE_URL + project.own.image;
      const summary = project[lang].summary;

      meta.updateMetaTags({
        title: `${project.own?.[lang].headline ?? `${project.title}: ${summary.replace(/\.$/, '')}`} | Hackeruna`,
        description: project.own?.[lang].lead ?? project[lang].description,
        lang, path, image,
        ...(image ? { imageWidth: 1280, imageHeight: 800 } : {})
      });
      schema.addMultipleSchemas([
        {
          '@context': 'https://schema.org',
          '@type': project.own ? 'SoftwareApplication' : 'CreativeWork',
          name: project.title,
          description: project[lang].description,
          url: project.link ?? pageUrl(lang, path),
          mainEntityOfPage: pageUrl(lang, path),
          ...(image ? { image } : {}),
          ...(project.own ? { applicationCategory: APP_CATEGORY[project.slug] ?? 'BusinessApplication', operatingSystem: 'Web' } : {}),
          creator: { '@id': `${SITE_URL}/#person` },
          keywords: project.technologies.join(', ')
        },
        schema.pageBreadcrumbs(lang, [
          { es: 'Proyectos', en: 'Projects', path: '/portfolio' },
          { es: project.title, en: project.title, path }
        ])
      ]);
    });
  }
}
