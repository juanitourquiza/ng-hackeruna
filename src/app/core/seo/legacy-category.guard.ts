import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { WordpressApiService } from '../services/wordpress-api.service';
import { splitUrl } from './site-url';

/** Enlaces antiguos `/es?category=29` → `/es/category/angular`. */
export const legacyCategoryGuard: CanActivateFn = (route, state) => {
  const id = Number(route.queryParamMap.get('category'));
  if (!Number.isInteger(id) || id <= 0) return true;

  const router = inject(Router);
  const { lang } = splitUrl(state.url);

  return inject(WordpressApiService).getCategoryById(id).pipe(
    map(category =>
      new RedirectCommand(router.createUrlTree(['/', lang, 'category', category.slug]), { replaceUrl: true })
    ),
    catchError(() => of(true))
  );
};
