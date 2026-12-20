import { Component, OnInit, inject, signal } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { AppButtonComponent } from '../../../../shared/components/atoms/app-button/app-button.component';
import { AppPageHeaderComponent } from '../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { SeoDocumentService } from '../../../../core/seo/seo-document.service';
import { canonicalSiteUrl } from '../../../../core/seo/site-seo';
import { DEFAULT_HOME_BANNER } from '../../../../core/config/home-banner.models';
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
import { HomeBannerService } from '../services/home-banner.service';

const HOME_TITLE = 'Regalos personalizados y papelería creativa | Design Lila';
const HOME_DESCRIPTION =
  'Encuentra agendas, papelería creativa, mugs, toppers y regalos personalizados para cada ocasión. Diseñamos a tu medida y enviamos a toda Colombia.';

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
export class HomePage implements OnInit {
  private readonly router = inject(Router);
  private readonly whatsappContact = inject(WhatsAppContactService);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly seoDocument = inject(SeoDocumentService);
  private readonly homeBannerService = inject(HomeBannerService);

  protected readonly banner = signal(DEFAULT_HOME_BANNER);

  ngOnInit(): void {
    const url = canonicalSiteUrl('/');
    this.title.setTitle(HOME_TITLE);
    this.seoDocument.clearPageRobots();
    this.seoDocument.setCanonicalUrl(url);
    this.meta.updateTag({ name: 'description', content: HOME_DESCRIPTION });
    this.meta.updateTag({ name: 'author', content: 'Design Lila' });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:title', content: HOME_TITLE });
    this.meta.updateTag({ property: 'og:description', content: HOME_DESCRIPTION });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.actualizarImagenSocial(DEFAULT_HOME_BANNER.image_url, DEFAULT_HOME_BANNER.image_alt);
    this.meta.updateTag({ property: 'og:locale', content: 'es_CO' });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.meta.updateTag({ name: 'twitter:title', content: HOME_TITLE });
    this.meta.updateTag({ name: 'twitter:description', content: HOME_DESCRIPTION });
    this.meta.removeTag('property="article:published_time"');
    this.meta.removeTag('name="keywords"');

    this.homeBannerService.cargar().subscribe({
      next: (banner) => {
        if (!banner) {
          return;
        }

        this.banner.set(banner);
        this.actualizarImagenSocial(banner.image_url, banner.image_alt || banner.title);
      },
      error: (error: unknown) => {
        console.error(
          'No se pudo cargar el banner de inicio; se conserva el diseño predeterminado.',
          error,
        );
      },
    });
  }

  private actualizarImagenSocial(imageUrl: string, imageAlt: string): void {
    this.meta.updateTag({ property: 'og:image', content: imageUrl });
    this.meta.updateTag({ property: 'og:image:alt', content: imageAlt });
    this.meta.updateTag({ name: 'twitter:image', content: imageUrl });
  }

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
  protected abrirNosotros(): void {
    void this.router.navigate(['/nosotros']);
  }

  contactar(): void {
    this.whatsappContact.contactar();
  }
}
