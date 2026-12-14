import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import type { ProductoPublico } from '../modelos/producto-publico.models';
import { ProductCatalogComponent } from '../components/product-catalog/product-catalog.component';
import { AppPageHeaderComponent } from '../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { AppButtonComponent } from '../../../../shared/components/atoms/app-button/app-button.component';

@Component({
  selector: 'app-store-page',
  standalone: true,
  imports: [ProductCatalogComponent, AppPageHeaderComponent, AppButtonComponent, RouterLink],
  templateUrl: './store-page.page.html',
  styleUrl: './store-page.page.scss',
})
export class StorePage {
  private readonly router = inject(Router);

  protected abrirProducto(producto: ProductoPublico): void {
    void this.router.navigate(['/productos', producto.slug]);
  }
}
