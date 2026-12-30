import {
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  PLATFORM_ID,
  inject,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { AppInputComponent } from '../../../../shared/components/atoms/app-input/app-input.component';
import { AppButtonComponent } from '../../../../shared/components/atoms/app-button/app-button.component';
import { RouterLink, Router } from '@angular/router';
import { CarritoService } from '../../carrito/services/carrito.service';
import { AppIconComponent } from '../../../../shared/components/atoms/app-icon/app-icon.component';
import { ProductosPublicosService } from '../../products/services/productos-publicos.service';
import type { ProductoCatalogoPublico } from '../../products/modelos/producto-publico.models';
import { MonedaPipe } from '../../../../shared/pipes/moneda.pipe';
import { cloudinaryImageUrl } from '../../../../shared/utils/cloudinary-image-url';
import { catchError, debounceTime, distinctUntilChanged, of, switchMap, tap } from 'rxjs';
@Component({
  selector: 'app-storefront-navbar',
  standalone: true,
  templateUrl: './storefront-navbar.component.html',
  styleUrl: './storefront-navbar.component.scss',
  imports: [
    AppInputComponent,
    AppButtonComponent,
    RouterLink,
    AppIconComponent,
    ReactiveFormsModule,
    MonedaPipe,
  ],
})
export class StorefrontNavbarComponent {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly productosService = inject(ProductosPublicosService);
  protected readonly carrito = inject(CarritoService);
  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly resultadosBusqueda = signal<ProductoCatalogoPublico[]>([]);
  protected readonly optimizedImageUrl = cloudinaryImageUrl;
  protected readonly buscando = signal(false);
  protected readonly errorBusqueda = signal(false);
  protected readonly terminoBusqueda = signal('');
  protected readonly resultadosAbiertos = signal(false);
  protected readonly menuAbierto = signal(false);
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  constructor() {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.searchControl.valueChanges
      .pipe(
        debounceTime(250),
        distinctUntilChanged(),
        tap((value) => {
          const termino = value.trim();
          this.terminoBusqueda.set(termino);
          this.errorBusqueda.set(false);

          if (termino.length < 2) {
            this.resultadosAbiertos.set(false);
            this.resultadosBusqueda.set([]);
            this.buscando.set(false);
          } else {
            this.resultadosAbiertos.set(true);
          }
        }),
        switchMap((value) => {
          const termino = value.trim();
          if (termino.length < 2) {
            return of([] as ProductoCatalogoPublico[]);
          }

          this.buscando.set(true);
          return this.productosService.buscarProductos(termino).pipe(
            tap(() => this.errorBusqueda.set(false)),
            catchError(() => {
              this.errorBusqueda.set(true);
              return of([] as ProductoCatalogoPublico[]);
            }),
            tap(() => this.buscando.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((productos) => this.resultadosBusqueda.set(productos));
  }

  protected abrirConsulta(): void {
    this.cerrarMenuConFoco();
    void this.router.navigate(['/consulta-pedido']);
  }

  protected alternarMenu(): void {
    this.menuAbierto.update((abierto) => !abierto);
  }

  protected cerrarMenu(): void {
    this.menuAbierto.set(false);
  }

  protected cerrarMenuConFoco(): void {
    const menuToggle = this.elementRef.nativeElement.querySelector(
      '.navbar-toggle',
    ) as HTMLButtonElement | null;
    menuToggle?.focus();
    this.cerrarMenu();
  }

  @HostListener('document:keydown.escape')
  protected cerrarMenuConEscape(): void {
    if (!this.menuAbierto()) {
      return;
    }

    this.cerrarMenuConFoco();
  }

  @HostListener('document:keydown', ['$event'])
  protected mantenerFocoEnMenu(event: KeyboardEvent): void {
    if (!this.menuAbierto() || event.key !== 'Tab') {
      return;
    }

    const panel = this.elementRef.nativeElement.querySelector(
      '.navbar-menu__panel',
    ) as HTMLElement | null;
    const elementosEnfocables = panel?.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ) as NodeListOf<HTMLElement> | undefined;

    if (!panel || !elementosEnfocables?.length) {
      return;
    }

    const primero = elementosEnfocables[0];
    const ultimo = elementosEnfocables[elementosEnfocables.length - 1];
    const focoActual = document.activeElement;

    if (event.shiftKey && (focoActual === primero || !panel.contains(focoActual))) {
      event.preventDefault();
      ultimo.focus();
    } else if (!event.shiftKey && focoActual === ultimo) {
      event.preventDefault();
      primero.focus();
    }
  }

  protected cerrarBusqueda(): void {
    this.searchControl.setValue('', { emitEvent: false });
    this.terminoBusqueda.set('');
    this.resultadosAbiertos.set(false);
    this.resultadosBusqueda.set([]);
    this.errorBusqueda.set(false);
  }

  protected abrirBusqueda(): void {
    if (this.searchControl.value.trim().length >= 2) {
      this.resultadosAbiertos.set(true);
    }
  }

  @HostListener('document:click', ['$event'])
  protected cerrarResultadosAlHacerClickFuera(event: MouseEvent): void {
    const target = event.target;
    if (!(target instanceof Node) || !this.elementRef.nativeElement.contains(target)) {
      this.resultadosAbiertos.set(false);
      this.cerrarMenu();
    }
  }
}
