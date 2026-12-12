import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StorefrontNavbarComponent } from '../../components/storefront-navbar/storefront-navbar.component';
import { AppPageHeaderComponent } from '../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { AppButtonComponent } from '../../../../shared/components/atoms/app-button/app-button.component';
import { CategoryGridComponent } from '../../categories/components/category-grid/category-grid.component';
import { StorefrontBenefitCardComponent } from '../../components/storefront-benefit-card/storefront-benefit-card.component';

@Component({
  selector: 'app-home-page',
  standalone: true,
  templateUrl: './home-page.page.html',
  styleUrl: './home-page.page.scss',
  imports: [
    RouterLink,
    StorefrontNavbarComponent,
    AppPageHeaderComponent,
    AppButtonComponent,
    CategoryGridComponent,
    StorefrontBenefitCardComponent,
  ],
})
export class HomePage {}
