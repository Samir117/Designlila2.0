import { Component } from '@angular/core';
import { AppPageHeaderComponent } from '../../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { CategoryGridComponent } from '../../components/category-grid/category-grid.component';

@Component({
  selector: 'app-categories-page',
  standalone: true,
  imports: [AppPageHeaderComponent, CategoryGridComponent],
  templateUrl: './categories-page.page.html',
  styleUrl: './categories-page.page.scss',
})
export class CategoriesPage {}
