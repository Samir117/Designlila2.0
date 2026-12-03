import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AppPageHeader } from '../../../../shared/ui/page-header/app-page-header';
import { ActionButton } from '../../../../shared/ui/action-button/action-button';
import { CatalogApi } from '../../../catalog/data-access/catalog-api.service';
import type { CatalogCategory } from '../../../catalog/data-access/catalog.models';
import { AppCategoryGrid } from '../../../catalog/ui/category-grid/app-category-grid';

@Component({
  selector: 'app-inicio',
  imports: [AppPageHeader, ActionButton, AppCategoryGrid],
  templateUrl: './inicio.html',
  styleUrl: './inicio.css',
})
export class Inicio {
  private readonly catalog = inject(CatalogApi);
  private readonly destroyRef = inject(DestroyRef);

  readonly categories = signal<CatalogCategory[]>([]);
  readonly categoriesLoading = signal(true);
  readonly categoriesError = signal(false);

  constructor() {
    this.catalog
      .getCategories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (categories) => {
          this.categories.set(categories);
          this.categoriesLoading.set(false);
        },
        error: () => {
          this.categoriesError.set(true);
          this.categoriesLoading.set(false);
        },
      });
  }
}
