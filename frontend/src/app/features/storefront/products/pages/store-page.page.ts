import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import type { ProductoPublico } from '../modelos/producto-publico.models';
import { ProductCatalogComponent } from '../components/product-catalog/product-catalog.component';
import { AppPageHeaderComponent } from '../../../../shared/components/organisms/app-page-header/app-page-header.component';

@Component({
  selector: 'app-store-page',
  standalone: true,
  imports: [ProductCatalogComponent, AppPageHeaderComponent],
  templateUrl: './store-page.page.html',
  styleUrl: './store-page.page.scss',
})
export class StorePage {
  private readonly router = inject(Router);

  protected abrirProducto(producto: ProductoPublico): void {
    void this.router.navigate(['/productos', producto.slug]);
  }
}
