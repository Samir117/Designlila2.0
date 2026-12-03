import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { CatalogCategory } from '../../data-access/catalog.models';

@Component({
  selector: 'app-category-grid',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './app-category-grid.html',
  styleUrl: './app-category-grid.css',
})
export class AppCategoryGrid {
  readonly categories = input.required<readonly CatalogCategory[]>();
}
