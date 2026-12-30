import { Component, OnInit, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppButtonComponent } from '../../../../shared/components/atoms/app-button/app-button.component';
import { MigajasDePanComponent } from '../../../../shared/components/molecules/migajas-de-pan/migajas-de-pan.component';
import type { MigajaDePan } from '../../../../shared/modelos/migajas-de-pan.models';
import { AppPageHeaderComponent } from '../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { MonedaPipe } from '../../../../shared/pipes/moneda.pipe';
import { cloudinaryImageUrl } from '../../../../shared/utils/cloudinary-image-url';
import { AppAlertService } from '../../../../shared/services/app-alert.service';
import { SeoDocumentService } from '../../../../core/seo/seo-document.service';
import type { LineaCarrito } from '../modelos/carrito.models';
import { CarritoService } from '../services/carrito.service';

@Component({
  selector: 'app-carrito-page',
  standalone: true,
  imports: [
    MigajasDePanComponent,
    RouterLink,
    AppPageHeaderComponent,
    AppButtonComponent,
    MonedaPipe,
  ],
  templateUrl: './carrito.page.html',
  styleUrl: './carrito.page.scss',
})
export class CarritoPage implements OnInit {
  protected readonly migajas: readonly MigajaDePan[] = [
    { texto: 'Inicio', url: '/' },
    { texto: 'Tienda', url: '/tienda' },
    { texto: 'Carrito' },
  ];

  protected readonly carrito = inject(CarritoService);
  protected readonly optimizedImageUrl = cloudinaryImageUrl;
  private readonly seoDocument = inject(SeoDocumentService);
  protected readonly productosFisicos = computed(() =>
    this.carrito.lineas().filter((linea) => linea.producto.tipoEntrega === 'fisico'),
  );
  protected readonly productosDigitales = computed(() =>
    this.carrito.lineas().filter((linea) => linea.producto.tipoEntrega === 'digital'),
  );
  protected readonly unidadesFisicas = computed(() => this.contarUnidades(this.productosFisicos()));
  protected readonly unidadesDigitales = computed(() =>
    this.contarUnidades(this.productosDigitales()),
  );
  protected readonly requiereEnvio = computed(() => this.productosFisicos().length > 0);
  protected readonly carritoMixto = computed(
    () => this.requiereEnvio() && this.productosDigitales().length > 0,
  );
  protected readonly descripcionCarrito = computed(() => {
    if (this.carrito.estaVacio()) return 'Agrega productos para empezar tu compra.';

    const cantidad = this.carrito.cantidadTotal();
    const conteo = `${cantidad} ${cantidad === 1 ? 'producto' : 'productos'}`;
    if (this.carritoMixto())
      return `${conteo} · Un solo pedido con envío físico y entrega digital.`;
    if (this.requiereEnvio()) return `${conteo} · Productos físicos enviados según el destino.`;
    return `${conteo} · Productos digitales disponibles después de aprobar el pago.`;
  });
  private readonly alertas = inject(AppAlertService);

  ngOnInit(): void {
    this.seoDocument.setPageNoIndex();
  }

  protected cambiarCantidad(linea: LineaCarrito, delta: number): void {
    const cantidad = linea.cantidad + delta;
    if (cantidad < 1 || cantidad > this.maximaCantidad(linea)) return;

    if (!this.carrito.cambiarCantidad(linea.producto.id, linea.variante?.id ?? null, cantidad)) {
      this.alertas.info('No se pudo actualizar la cantidad. Verifica las unidades disponibles.');
    }
  }

  protected eliminar(linea: LineaCarrito): void {
    this.carrito.quitar(linea.producto.id, linea.variante?.id ?? null);
  }

  protected maximaCantidad(linea: LineaCarrito): number {
    return Math.min(999, linea.stockMaximo ?? 999);
  }

  protected descripcionLinea(linea: LineaCarrito): string {
    if (linea.producto.tipoEntrega === 'digital') {
      const descripcion = linea.producto.descripcionCorta?.trim();
      return descripcion
        ? `${descripcion} · Entrega digital disponible después de aprobar el pago.`
        : 'Entrega digital disponible después de aprobar el pago.';
    }

    if (linea.variante) {
      const atributos = Object.entries(linea.variante.atributos)
        .map(([nombre, valor]) => `${nombre}: ${String(valor)}`)
        .join(' · ');
      return `${linea.variante.nombre}${atributos ? ` · ${atributos}` : ''}`;
    }

    const descripcion = linea.producto.descripcionCorta?.trim();
    if (descripcion) return descripcion;

    return linea.producto.sku ? `SKU ${linea.producto.sku}` : 'Producto físico';
  }

  private contarUnidades(lineas: readonly LineaCarrito[]): number {
    return lineas.reduce((total, linea) => total + linea.cantidad, 0);
  }
}
