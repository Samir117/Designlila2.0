import { Component, OnInit, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { SeoDocumentService } from '../../../../core/seo/seo-document.service';
import { canonicalSiteUrl } from '../../../../core/seo/site-seo';
import type { ProductoPublico } from '../modelos/producto-publico.models';
import { ProductCatalogComponent } from '../components/product-catalog/product-catalog.component';
import { AppPageHeaderComponent } from '../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { AppButtonComponent } from '../../../../shared/components/atoms/app-button/app-button.component';
import { WhatsAppContactService } from '../../services/whatsapp-contact.service';
import { CategoryGridComponent } from '../../categories/components/category-grid/category-grid.component';
@Component({
  selector: 'app-store-page',
  standalone: true,
  imports: [
    ProductCatalogComponent,
    AppPageHeaderComponent,
    AppButtonComponent,
    RouterLink,
    CategoryGridComponent,
  ],
  templateUrl: './store-page.page.html',
  styleUrl: './store-page.page.scss',
})
export class StorePage implements OnInit {
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly seoDocument = inject(SeoDocumentService);
  private readonly whatsappContact = inject(WhatsAppContactService);
  ngOnInit(): void {
    const title = 'Regalos personalizados y papelería creativa | Tienda Design Lila';
    const description =
      'Compra regalos personalizados, papelería creativa e insumos para tus proyectos. Enviamos a toda Colombia.';
    const url = canonicalSiteUrl('/tienda');

    this.title.setTitle(title);
    this.seoDocument.clearPageRobots();
    this.seoDocument.setCanonicalUrl(url);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary' });
    this.meta.updateTag({ name: 'twitter:title', content: title });
    this.meta.updateTag({ name: 'twitter:description', content: description });
  }

  protected abrirProducto(producto: ProductoPublico): void {
    void this.router.navigate(['/productos', producto.slug]);
  }

  protected abrirCategorias(): void {
    void this.router.navigate(['/categorias']);
  }

  contactar(): void {
    this.whatsappContact.contactar();
  }
}
