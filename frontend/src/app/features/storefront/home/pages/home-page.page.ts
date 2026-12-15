import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AppPageHeaderComponent } from '../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { AppButtonComponent } from '../../../../shared/components/atoms/app-button/app-button.component';
import { CategoryGridComponent } from '../../categories/components/category-grid/category-grid.component';
import { StorefrontBenefitCardComponent } from '../../components/storefront-benefit-card/storefront-benefit-card.component';
import { FeaturedProductsComponent } from '../../components/featured-products/featured-products.component';
import { StorefrontReviewCardComponent } from '../../components/storefront-review-card/storefront-review-card.component';
import {
  StorefrontFaqComponent,
  type StorefrontFaqItem,
} from '../../components/storefront-faq/storefront-faq.component';
import { StorefrontProductGalleryComponent } from '../../components/storefront-product-gallery/storefront-product-gallery.component';
import type { ProductoPublico } from '../../products/modelos/producto-publico.models';
import { WhatsAppContactService } from '../../services/whatsapp-contact.service';

@Component({
  selector: 'app-home-page',
  standalone: true,
  templateUrl: './home-page.page.html',
  styleUrl: './home-page.page.scss',
  imports: [
    AppPageHeaderComponent,
    AppButtonComponent,
    CategoryGridComponent,
    StorefrontBenefitCardComponent,
    FeaturedProductsComponent,
    StorefrontReviewCardComponent,
    StorefrontFaqComponent,
    StorefrontProductGalleryComponent,
  ],
})
export class HomePage {
  private readonly router = inject(Router);
  private readonly whatsappContact = inject(WhatsAppContactService);

  protected readonly faqs: readonly StorefrontFaqItem[] = [
    {
      id: '1',
      question: '¿Qué productos ofrece Design Lila?',
      answer:
        'Agendas y libretas, mugs y termos, toppers para tortas, cajas, insumos y regalos personalizados. Si no ves lo que buscas, escríbenos: casi todo se puede diseñar.',
    },
    {
      id: '2',
      question: '¿Los productos son personalizados?',
      answer:
        'Sí. Cada pieza se personaliza con el nombre, la fecha, la frase o el diseño que nos envíes, y te mostramos la propuesta antes de producir.',
    },
    {
      id: '3',
      question: '¿Cuánto tarda la elaboración del pedido?',
      answer:
        'Trabajamos sobre pedido. Al aprobar el diseño te confirmamos la fecha de entrega según la cantidad y el tipo de producto.',
    },
    {
      id: '4',
      question: '¿Realizan envíos?',
      answer:
        'Sí, despachamos a toda Colombia. En Barranquilla coordinamos la entrega directamente contigo.',
    },
    {
      id: '5',
      question: '¿Puedo hacer pedidos para eventos grandes?',
      answer: 'Sí: hacemos pedidos para matrimonios, cumpleaños, empresas y eventos.',
    },
    {
      id: '6',
      question: '¿Cómo hago un pedido personalizado?',
      answer:
        'Escríbenos por WhatsApp con tu idea y la fecha en que la necesitas. Te enviamos la propuesta, ajustamos detalles y confirmamos el pedido.',
    },
  ];

  protected abrirProducto(producto: ProductoPublico): void {
    void this.router.navigate(['/productos', producto.slug]);
  }

  protected abrirCategorias(): void {
    void this.router.navigate(['/categorias']);
  }
  protected abrirTienda(): void {
    void this.router.navigate(['/tienda']);
  }

  contactar(): void {
    this.whatsappContact.contactar();
  }
}
