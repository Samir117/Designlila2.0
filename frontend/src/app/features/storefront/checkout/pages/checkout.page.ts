import { isPlatformBrowser } from '@angular/common';
import { AbstractControl } from '@angular/forms';
import {
  Component,
  DestroyRef,
  OnInit,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MensajeErrorService } from '../../../../core/api/mensaje-error.service';
import { SeoDocumentService } from '../../../../core/seo/seo-document.service';
import { AppButtonComponent } from '../../../../shared/components/atoms/app-button/app-button.component';
import { AppErrorMessageComponent } from '../../../../shared/components/molecules/app-error-message/app-error-message.component';
import { MigajasDePanComponent } from '../../../../shared/components/molecules/migajas-de-pan/migajas-de-pan.component';
import type { MigajaDePan } from '../../../../shared/modelos/migajas-de-pan.models';
import { AppPageHeaderComponent } from '../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { MonedaPipe } from '../../../../shared/pipes/moneda.pipe';
import { CarritoService } from '../../carrito/services/carrito.service';
import type { TarifaEnvioPublica } from '../../modelos/tarifa-envio-publica.model';
import { TarifasEnvioPublicasService } from '../../services/tarifas-envio-publicas.service';
import type {
  ArticuloResumenCheckout,
  CrearPedidoCheckoutInput,
  MetodoPagoCheckout,
  PedidoCheckoutCreado,
} from '../modelos/checkout.models';
import { OpcionMetodoPago } from '../modelos/checkout.models';
import { CheckoutService } from '../services/checkout.service';

@Component({
  selector: 'app-checkout-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MigajasDePanComponent,
    AppPageHeaderComponent,
    AppButtonComponent,
    AppErrorMessageComponent,
    MonedaPipe,
  ],
  templateUrl: './checkout.page.html',
  styleUrl: './checkout.page.scss',
})
export class CheckoutPage implements OnInit {
  protected readonly carrito = inject(CarritoService);
  protected readonly paso = signal<1 | 2 | 3>(1);
  protected readonly tarifas = signal<TarifaEnvioPublica[]>([]);
  protected readonly cargandoTarifas = signal(false);
  protected readonly errorTarifas = signal<string | null>(null);
  protected readonly errorCheckout = signal<string | null>(null);
  protected readonly errorComprobante = signal<string | null>(null);
  protected readonly isSubmitting = signal(false);
  protected readonly intentoContinuar = signal(false);
  protected readonly intentoEnviarPago = signal(false);
  protected readonly comprobante = signal<File | null>(null);
  protected readonly pedido = signal<PedidoCheckoutCreado | null>(null);
  protected readonly reporteRecibido = signal(false);
  protected readonly estadoPago = signal<string | null>(null);
  protected readonly departamentoSeleccionado = signal('');
  protected readonly ciudadSeleccionada = signal('');

  protected readonly migajas: readonly MigajaDePan[] = [
    { texto: 'Inicio', url: '/' },
    { texto: 'Carrito', url: '/carrito' },
    { texto: 'Finalizar pedido' },
  ];

  protected readonly metodosPago: readonly OpcionMetodoPago[] = [
    { label: 'Nequi', value: 'nequi' },
    { label: 'Llave Bre-B', value: 'llave' },
    { label: 'Daviplata', value: 'daviplata' },
  ];

  protected readonly formulario = new FormGroup({
    contacto: new FormGroup({
      nombre: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(150)],
      }),
      apellido: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(150)] }),
      correo: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.email, Validators.maxLength(190)],
      }),
      telefono: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(30)],
      }),
      documento: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(40)] }),
    }),
    envio: new FormGroup({
      direccion: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(255)],
      }),
      complemento: new FormControl('', {
        nonNullable: true,
        validators: [Validators.maxLength(255)],
      }),
      departamento: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      ciudad: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      codigoPostal: new FormControl('', {
        nonNullable: true,
        validators: [Validators.maxLength(20)],
      }),
    }),
    aceptaPoliticas: new FormControl(false, {
      nonNullable: true,
      validators: [Validators.requiredTrue],
    }),
  });

  protected readonly formularioPago = new FormGroup({
    metodo: new FormControl<MetodoPagoCheckout>('nequi', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    referencia: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(120)] }),
  });

  protected readonly requiereEnvio = computed(
    () =>
      this.pedido()?.requires_shipping ??
      this.carrito.items().some((item) => item.producto.tipoEntrega === 'fisico'),
  );
  protected readonly lineasResumen = computed<ArticuloResumenCheckout[]>(() => {
    const pedido = this.pedido();
    if (pedido) {
      return pedido.items.map((item, indice) => ({
        id: indice,
        nombre: item.name,
        detalle: item.variant_name || item.sku || null,
        tipoEntrega: item.delivery_type,
        cantidad: item.quantity,
        subtotal: item.subtotal,
      }));
    }

    return this.carrito.lineas().map((linea) => ({
      id: linea.producto.id * 1000 + (linea.variante?.id ?? 0),
      nombre: linea.producto.nombre,
      detalle:
        linea.variante?.nombre ?? linea.producto.descripcionCorta ?? linea.producto.sku ?? null,
      tipoEntrega: linea.producto.tipoEntrega,
      cantidad: linea.cantidad,
      subtotal: linea.subtotal,
    }));
  });
  protected readonly carritoMixto = computed(
    () =>
      this.lineasResumen().some((linea) => linea.tipoEntrega === 'fisico') &&
      this.lineasResumen().some((linea) => linea.tipoEntrega === 'digital'),
  );
  protected readonly cantidadProductosResumen = computed(() =>
    this.lineasResumen().reduce((total, linea) => total + linea.cantidad, 0),
  );
  protected readonly departamentos = computed(() =>
    [...new Set(this.tarifas().map((tarifa) => tarifa.department))].sort((a, b) =>
      a.localeCompare(b, 'es'),
    ),
  );
  protected readonly ciudades = computed(() =>
    this.tarifas()
      .filter((tarifa) => tarifa.department === this.departamentoSeleccionado())
      .map((tarifa) => tarifa.city)
      .filter((ciudad, indice, ciudades) => ciudades.indexOf(ciudad) === indice)
      .sort((a, b) => a.localeCompare(b, 'es')),
  );
  protected readonly tarifaSeleccionada = computed(
    () =>
      this.tarifas().find(
        (tarifa) =>
          tarifa.department === this.departamentoSeleccionado() &&
          tarifa.city === this.ciudadSeleccionada(),
      ) ?? null,
  );
  protected readonly subtotalCompra = computed(
    () => this.pedido()?.subtotal ?? this.carrito.subtotal(),
  );
  protected readonly descuentoCompra = computed(
    () => this.pedido()?.discount ?? this.carrito.descuentoCantidadTotal(),
  );
  protected readonly costoEnvio = computed(() => {
    const pedido = this.pedido();
    if (pedido) return pedido.shipping_cost;
    if (!this.requiereEnvio()) return '0.00';
    const tarifa = this.tarifaSeleccionada();
    return tarifa ? (tarifa.shipping_cost ?? '0.00') : null;
  });
  protected readonly envioPorCotizar = computed(() => {
    const pedido = this.pedido();
    return pedido
      ? pedido.shipping_quote_pending
      : this.tarifaSeleccionada()?.rate_type === 'carrier_quote';
  });
  protected readonly totalCompra = computed(() => {
    const pedido = this.pedido();
    if (pedido) return pedido.total;
    const costoEnvio = this.costoEnvio();
    return costoEnvio === null ? null : this.carrito.totalConEnvio(costoEnvio);
  });

  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly checkout = inject(CheckoutService);
  private readonly tarifasEnvio = inject(TarifasEnvioPublicasService);
  private readonly mensajeError = inject(MensajeErrorService);
  private readonly seoDocument = inject(SeoDocumentService);

  ngOnInit(): void {
    this.seoDocument.setPageNoIndex();
    this.formulario.controls.envio.controls.departamento.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((departamento) => {
        this.departamentoSeleccionado.set(departamento);
        this.formulario.controls.envio.controls.ciudad.setValue('');
        this.ciudadSeleccionada.set('');
      });

    this.formulario.controls.envio.controls.ciudad.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ciudad) => this.ciudadSeleccionada.set(ciudad));

    if (!isPlatformBrowser(this.platformId)) return;
    if (this.carrito.estaVacio()) {
      void this.router.navigate(['/carrito']);
      return;
    }
    if (this.requiereEnvio()) this.cargarTarifas();
  }

  protected cargarTarifas(): void {
    this.cargandoTarifas.set(true);
    this.errorTarifas.set(null);
    this.tarifasEnvio
      .listarDestinos()
      .pipe(
        finalize(() => this.cargandoTarifas.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (tarifas) => this.tarifas.set(tarifas),
        error: (error: unknown) =>
          this.errorTarifas.set(
            this.mensajeError.obtener(error, {
              conexion:
                'No se pudieron cargar los destinos. Verifica tu conexión e inténtalo nuevamente.',
              servidor: 'No se pudieron cargar los destinos. Inténtalo más tarde.',
              generico: 'No se pudieron cargar los destinos. Inténtalo nuevamente.',
            }),
          ),
      });
  }

  protected continuarAPago(): void {
    this.intentoContinuar.set(true);
    this.errorCheckout.set(null);
    const contacto = this.formulario.controls.contacto;
    contacto.markAllAsTouched();

    if (contacto.invalid) return;

    if (this.requiereEnvio()) {
      const envio = this.formulario.controls.envio;
      envio.markAllAsTouched();
      if (envio.invalid || !this.tarifaSeleccionada()) return;
    }

    this.formulario.controls.aceptaPoliticas.markAsTouched();
    if (!this.formulario.controls.aceptaPoliticas.valid) return;

    this.paso.set(2);
    this.intentoEnviarPago.set(false);
  }

  protected volverADatos(): void {
    if (this.pedido()) return;
    this.paso.set(1);
    this.errorCheckout.set(null);
  }

  protected seleccionarComprobante(event: Event): void {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;

    this.errorComprobante.set(null);
    const file = input.files?.[0] ?? null;
    if (!file) {
      this.comprobante.set(null);
      return;
    }

    const tiposPermitidos = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    const extensionPermitida = /\.(pdf|jpe?g|png|webp)$/i.test(file.name);
    if (
      (!tiposPermitidos.includes(file.type) && !extensionPermitida) ||
      file.size > 5 * 1024 * 1024
    ) {
      this.comprobante.set(null);
      input.value = '';
      this.errorComprobante.set('Adjunta un PDF, JPG, PNG o WebP de máximo 5 MB.');
      return;
    }

    this.comprobante.set(file);
  }

  protected enviarPago(): void {
    this.intentoEnviarPago.set(true);
    this.errorCheckout.set(null);
    this.formularioPago.markAllAsTouched();
    if (this.formularioPago.invalid) return;

    const comprobante = this.comprobante();
    if (!comprobante) {
      this.errorComprobante.set('Adjunta el comprobante de pago para continuar.');
      return;
    }

    this.isSubmitting.set(true);
    this.checkout
      .finalizarCheckout(this.crearPayloadPedido(), {
        method: this.formularioPago.controls.metodo.value,
        transaction_reference: this.formularioPago.controls.referencia.value.trim() || null,
        receipt: comprobante,
      })
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (pedido) => {
          this.pedido.set(pedido);
          this.reporteRecibido.set(pedido.payment_status === 'reportado');
          this.estadoPago.set(pedido.payment_status);
          this.carrito.vaciar();
          this.paso.set(3);
        },
        error: (error: unknown) =>
          this.errorCheckout.set(
            this.mensajeError.obtener(error, {
              conexion:
                'No se pudo completar el pedido o guardar el comprobante. No se generó el pedido; revisa tu conexión e inténtalo nuevamente.',
              servidor:
                'No se pudo completar el pedido o guardar el comprobante. No se generó el pedido; inténtalo nuevamente más tarde.',
              generico:
                'No se pudo completar el pedido o guardar el comprobante. No se generó el pedido; inténtalo nuevamente.',
            }),
          ),
      });
  }
  protected obtenerError(control: AbstractControl | null): string | null {
    if (!control?.touched || control.valid) return null;
    if (control.hasError('required')) return 'Este campo es obligatorio.';
    if (control.hasError('email')) return 'Escribe un correo electrónico válido.';
    return 'Revisa el valor ingresado.';
  }

  protected volverATienda(): void {
    void this.router.navigate(['/tienda']);
  }

  private crearPayloadPedido(): CrearPedidoCheckoutInput {
    const contacto = this.formulario.controls.contacto.getRawValue();
    const envio = this.formulario.controls.envio.getRawValue();
    const nombreCompleto = [contacto.nombre.trim(), contacto.apellido.trim()]
      .filter(Boolean)
      .join(' ');

    return {
      customer: {
        name: contacto.nombre.trim(),
        last_name: contacto.apellido.trim() || null,
        email: contacto.correo.trim(),
        phone: contacto.telefono.trim(),
        document: contacto.documento.trim() || null,
      },
      ...(this.requiereEnvio() && this.tarifaSeleccionada()
        ? {
            shipping: {
              recipient: nombreCompleto,
              address: envio.direccion.trim(),
              complement: envio.complemento.trim() || null,
              city: this.tarifaSeleccionada()!.city,
              department: this.tarifaSeleccionada()!.department,
              postal_code: envio.codigoPostal.trim() || null,
              country: 'Colombia',
            },
          }
        : {}),
      items: this.carrito.items().map((item) => ({
        product_id: item.producto.id,
        ...(item.variante ? { variant_id: item.variante.id } : {}),
        quantity: item.cantidad,
      })),
    };
  }
}
