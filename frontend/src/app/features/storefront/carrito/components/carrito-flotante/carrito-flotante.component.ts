import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { MonedaPipe } from '../../../../../shared/pipes/moneda.pipe';
import { cloudinaryImageUrl } from '../../../../../shared/utils/cloudinary-image-url';
import type { LineaCarrito } from '../../modelos/carrito.models';
import { CarritoService } from '../../services/carrito.service';

@Component({
  selector: 'app-carrito-flotante',
  imports: [RouterLink, MonedaPipe],
  templateUrl: './carrito-flotante.component.html',
  styleUrl: './carrito-flotante.component.scss',
})
export class CarritoFlotanteComponent {
  protected readonly carrito = inject(CarritoService);
  protected readonly optimizedImageUrl = cloudinaryImageUrl;
  private readonly router = inject(Router);
  private readonly panel = viewChild.required<ElementRef<HTMLDialogElement>>('panel');

  // El botón no se muestra en el panel de administración, el carrito ni el checkout.
  protected readonly oculto = toSignal(
    this.router.events.pipe(
      filter((evento) => evento instanceof NavigationEnd),
      map((evento) => /^\/(admin|carrito|checkout)/.test(evento.urlAfterRedirects)),
    ),
    { initialValue: /^\/(admin|carrito|checkout)/.test(this.router.url) },
  );

  constructor() {
    effect(() => {
      const abierto = this.carrito.panelAbierto();
      const dialogo = this.panel().nativeElement;
      if (abierto && !dialogo.open) dialogo.showModal();
      else if (!abierto && dialogo.open) dialogo.close();
    });
  }

  protected clicFuera(evento: MouseEvent): void {
    if (evento.target === this.panel().nativeElement) this.carrito.cerrarPanel();
  }

  protected atributos(linea: LineaCarrito): string {
    return Object.values(linea.variante?.atributos ?? {})
      .map(String)
      .join(' · ');
  }

  protected maximo(linea: LineaCarrito): number {
    return Math.min(999, linea.stockMaximo ?? 999);
  }

  protected cambiar(linea: LineaCarrito, delta: number): void {
    this.carrito.cambiarCantidad(
      linea.producto.id,
      linea.variante?.id ?? null,
      linea.cantidad + delta,
    );
  }

  protected eliminar(linea: LineaCarrito): void {
    this.carrito.quitar(linea.producto.id, linea.variante?.id ?? null);
  }
}
