import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  WritableSignal,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  EMPTY,
  Subject,
  catchError,
  debounceTime,
  distinctUntilChanged,
  finalize,
  map,
  switchMap,
  takeUntil,
  tap,
} from 'rxjs';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { AppInputComponent } from '../../../../../shared/components/atoms/app-input/app-input.component';
import { AppModalComponent } from '../../../../../shared/components/molecules/app-modal/app-modal.component';
import { AppSelectComponent } from '../../../../../shared/components/atoms/app-select/app-select.component';
import type {
  CatalogProduct,
  CatalogProductDetail,
  CatalogProductVariant,
  ManualOrderItem,
  ManualOrderPayload,
  ManualOrderResult,
} from '../../modelos/pedidomanual.models';
import { ManualOrderService } from '../../services/manual-order.service';
type DeliveryType = '' | 'fisico' | 'digital';
type LineMode = 'catalog' | 'custom';

type OrderLineForm = FormGroup<{
  productId: FormControl<string>;
  variantId: FormControl<string>;
  name: FormControl<string>;
  sku: FormControl<string>;
  unitPrice: FormControl<string>;
  quantity: FormControl<string>;
  deliveryType: FormControl<DeliveryType>;
}>;

interface ProductLineState {
  id: number;
  form: OrderLineForm;
  searchControl: FormControl<string>;
  mode: WritableSignal<LineMode>;
  results: WritableSignal<CatalogProduct[]>;
  selectedProduct: WritableSignal<CatalogProductDetail | CatalogProduct | null>;
  variants: WritableSignal<CatalogProductVariant[]>;
  isSearching: WritableSignal<boolean>;
  isLoadingDetails: WritableSignal<boolean>;
  searchError: WritableSignal<string>;
  detailError: WritableSignal<string>;
  destroyed$: Subject<void>;
}

function createOrderLineForm(): OrderLineForm {
  return new FormGroup({
    productId: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    variantId: new FormControl('', { nonNullable: true }),
    name: new FormControl('', { nonNullable: true }),
    sku: new FormControl('', { nonNullable: true }),
    unitPrice: new FormControl('', { nonNullable: true }),
    quantity: new FormControl('1', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(/^\d+$/),
        Validators.min(1),
        Validators.max(99),
      ],
    }),
    deliveryType: new FormControl<DeliveryType>('', { nonNullable: true }),
  });
}

@Component({
  selector: 'app-manual-order-modal',
  standalone: true,
  imports: [
    AppModalComponent,
    AppButtonComponent,
    AppInputComponent,
    AppSelectComponent,
    ReactiveFormsModule,
  ],
  templateUrl: './manual-order-modal.component.html',
  styleUrl: './manual-order-modal.component.scss',
})
export class ManualOrderModalComponent {
  readonly open = input(false);
  readonly close = output<void>();
  private readonly destroyRef = inject(DestroyRef);
  private readonly orderService = inject(ManualOrderService);
  private nextLineId = 0;

  protected readonly orderLines = signal<ProductLineState[]>([]);
  protected readonly shippingRequired = signal(false);
  protected readonly submitted = signal(false);
  protected readonly isSubmitting = signal(false);
  protected readonly submitError = signal('');
  protected readonly dateError = signal('');
  protected readonly createdOrder = signal<ManualOrderResult | null>(null);

  protected readonly opcionesTipoEntrega = [
    { label: 'Físico', value: 'fisico' },
    { label: 'Digital', value: 'digital' },
  ] as const;

  readonly pagoOptions = [
    { label: 'Nequi', value: 'nequi' },
    { label: 'Bre-B', value: 'llave' },
    { label: 'Daviplata', value: 'daviplata' },
    { label: 'Efectivo', value: 'efectivo' },
  ];

  protected get paymentMethodError(): string | null {
    const control = this.formPedidoManual.controls.payment.controls.method;
    return control.touched && control.hasError('required') ? 'Selecciona un método de pago.' : null;
  }

  protected readonly formPedidoManual = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(150)],
    }),
    lastName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(150)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(190)],
    }),
    phone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(30)],
    }),
    document: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(40)],
    }),
    scheduledDate: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    scheduledDeliveryDate: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    items: new FormArray<OrderLineForm>([]),
    shipping: new FormGroup({
      recipient: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(150)],
      }),
      address: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(255)],
      }),
      complement: new FormControl('', {
        nonNullable: true,
        validators: [Validators.maxLength(255)],
      }),
      city: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(100)],
      }),
      department: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(100)],
      }),
      postalCode: new FormControl('', {
        nonNullable: true,
        validators: [Validators.maxLength(20)],
      }),
      country: new FormControl('Colombia', { nonNullable: true }),
    }),
    payment: new FormGroup({
      method: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(50)],
      }),
      transactionReference: new FormControl('', {
        nonNullable: true,
        validators: [Validators.maxLength(120)],
      }),
    }),
  });

  constructor() {
    this.formPedidoManual.controls.shipping.disable({ emitEvent: false });
    this.addOrderLine();
  }

  protected addOrderLine(): void {
    if (this.orderLines().length >= 30) {
      return;
    }

    const line: ProductLineState = {
      id: this.nextLineId++,
      form: createOrderLineForm(),
      searchControl: new FormControl('', { nonNullable: true }),
      mode: signal<LineMode>('catalog'),
      results: signal<CatalogProduct[]>([]),
      selectedProduct: signal<CatalogProductDetail | CatalogProduct | null>(null),
      variants: signal<CatalogProductVariant[]>([]),
      isSearching: signal(false),
      isLoadingDetails: signal(false),
      searchError: signal(''),
      detailError: signal(''),
      destroyed$: new Subject<void>(),
    };

    this.formPedidoManual.controls.items.push(line.form);
    this.orderLines.update((lines) => [...lines, line]);
    this.connectLine(line);
  }

  protected removeOrderLine(line: ProductLineState): void {
    const index = this.orderLines().findIndex((item) => item.id === line.id);
    if (index < 0 || this.orderLines().length <= 1) {
      return;
    }

    line.destroyed$.next();
    line.destroyed$.complete();
    this.formPedidoManual.controls.items.removeAt(index);
    this.orderLines.update((lines) => lines.filter((item) => item.id !== line.id));
    this.updateShippingRequirement();
  }

  protected setLineMode(line: ProductLineState, mode: LineMode): void {
    if (line.mode() === mode) {
      return;
    }

    const searchTerm = line.searchControl.value.trim();
    line.mode.set(mode);
    line.searchControl.setValue('', { emitEvent: false });
    line.results.set([]);
    line.selectedProduct.set(null);
    line.variants.set([]);
    line.searchError.set('');
    line.detailError.set('');
    line.form.controls.productId.setValue('');
    line.form.controls.variantId.setValue('');
    line.form.controls.name.setValue(mode === 'custom' ? searchTerm : '');
    line.form.controls.sku.setValue('');
    line.form.controls.unitPrice.setValue('');
    line.form.controls.deliveryType.setValue('');

    if (mode === 'custom') {
      line.form.controls.productId.clearValidators();
      line.form.controls.variantId.clearValidators();
      line.form.controls.name.setValidators([Validators.required, Validators.maxLength(255)]);
      line.form.controls.sku.setValidators([Validators.maxLength(80)]);
      line.form.controls.unitPrice.setValidators([
        Validators.required,
        Validators.pattern(/^(0|[1-9]\d{0,9})(\.\d{1,2})?$/),
        Validators.min(0.01),
        Validators.max(9999999999),
      ]);
      line.form.controls.deliveryType.setValidators([Validators.required]);
    } else {
      line.form.controls.productId.setValidators([Validators.required]);
      line.form.controls.variantId.clearValidators();
      line.form.controls.name.clearValidators();
      line.form.controls.sku.clearValidators();
      line.form.controls.unitPrice.clearValidators();
      line.form.controls.deliveryType.clearValidators();
    }

    this.updateLineValidity(line);
    this.updateShippingRequirement();
  }

  protected selectProduct(line: ProductLineState, product: CatalogProduct): void {
    line.searchControl.setValue(product.nombre, { emitEvent: false });
    line.results.set([]);
    line.searchError.set('');
    line.detailError.set('');
    line.variants.set([]);
    line.selectedProduct.set(product);
    line.form.controls.productId.setValue(String(product.id));
    line.form.controls.variantId.setValue('');

    const needsVariant = product.modo_inventario === 'variantes';
    line.form.controls.variantId.setValidators(needsVariant ? [Validators.required] : []);
    line.form.controls.variantId.updateValueAndValidity({ emitEvent: false });
    this.updateShippingRequirement();

    if (!needsVariant) {
      return;
    }

    line.isLoadingDetails.set(true);
    this.orderService
      .getProduct(Number(product.id))
      .pipe(
        takeUntil(line.destroyed$),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => line.isLoadingDetails.set(false)),
      )
      .subscribe({
        next: (detail) => {
          const variants = detail.variants.filter((variant) => Number(variant.estado) === 1);
          line.selectedProduct.set(detail);
          line.variants.set(variants);
          if (variants.length === 0) {
            line.detailError.set('Este producto no tiene variantes activas.');
          }
        },
        error: (error: unknown) => {
          line.detailError.set(this.errorMessage(error));
        },
      });
  }

  protected variantOptions(line: ProductLineState) {
    return line.variants().map((variant) => ({
      label: this.variantLabel(variant),
      value: String(variant.id),
      disabled:
        line.selectedProduct()?.tipo_entrega === 'fisico' &&
        Number(line.selectedProduct()?.controlar_stock) === 1 &&
        Number(variant.stock) < Number(line.form.controls.quantity.value),
    }));
  }

  protected variantError(line: ProductLineState): string | null {
    const control = line.form.controls.variantId;
    return control.touched && control.hasError('required') ? 'Selecciona una variante.' : null;
  }

  protected deliveryTypeError(line: ProductLineState): string | null {
    const control = line.form.controls.deliveryType;
    return control.touched && control.hasError('required')
      ? 'Selecciona el tipo de entrega.'
      : null;
  }

  protected lineProductError(line: ProductLineState): string | null {
    const control = line.form.controls.productId;
    return this.submitted() && control.invalid ? 'Selecciona un producto del catálogo.' : null;
  }

  protected selectedPrice(line: ProductLineState): string {
    const product = line.selectedProduct();
    if (!product) {
      return '';
    }

    const variantId = line.form.controls.variantId.value;
    const variant = line.variants().find((item) => String(item.id) === variantId);
    const price = variant?.precio ?? product.precio_oferta ?? product.precio;

    return this.formatPrice(price);
  }

  protected formatPrice(price: number | string | null, currency = 'COP'): string {
    if (price === null || price === '') {
      return 'Precio no disponible';
    }

    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(Number(price));
  }

  protected canAddOrderLine(): boolean {
    return this.orderLines().length < 30;
  }

  protected closeModal(): void {
    this.close.emit();
    this.resetForm();
  }

  protected showNoResults(line: ProductLineState): boolean {
    return (
      line.searchControl.value.trim().length >= 2 &&
      !line.isSearching() &&
      !line.searchError() &&
      line.results().length === 0 &&
      !line.selectedProduct()
    );
  }

  protected useSearchAsCustomItem(line: ProductLineState): void {
    this.setLineMode(line, 'custom');
  }

  protected submit(): void {
    this.submitted.set(true);
    this.submitError.set('');
    this.dateError.set('');
    this.formPedidoManual.markAllAsTouched();
    for (const line of this.orderLines()) {
      line.searchControl.markAsTouched();
      line.form.markAllAsTouched();
    }

    if (this.formPedidoManual.invalid) {
      return;
    }

    const values = this.formPedidoManual.getRawValue();
    if (values.scheduledDeliveryDate < values.scheduledDate) {
      this.dateError.set(
        'La fecha programada de entrega no puede ser anterior a la fecha de agendamiento.',
      );
      return;
    }

    const payload = this.buildPayload(values);
    this.isSubmitting.set(true);
    this.orderService
      .createManualOrder(payload)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSubmitting.set(false)),
      )
      .subscribe({
        next: (result) => this.createdOrder.set(result),
        error: (error: unknown) => {
          this.submitError.set(this.errorMessage(error));
        },
      });
  }

  private connectLine(line: ProductLineState): void {
    line.searchControl.valueChanges
      .pipe(
        debounceTime(250),
        map((value) => value.trim()),
        distinctUntilChanged(),
        tap(() => {
          line.results.set([]);
          line.searchError.set('');
          line.detailError.set('');
          if (line.selectedProduct()) {
            line.selectedProduct.set(null);
            line.variants.set([]);
            line.form.controls.productId.setValue('');
            line.form.controls.variantId.setValue('');
            line.form.controls.variantId.clearValidators();
            line.form.controls.variantId.updateValueAndValidity({
              emitEvent: false,
            });
            this.updateShippingRequirement();
          }
        }),
        switchMap((query) => {
          if (query.length < 2) {
            line.isSearching.set(false);
            return EMPTY;
          }

          line.isSearching.set(true);
          return this.orderService.searchProducts(query).pipe(
            tap((results) => line.results.set(results)),
            catchError((error: unknown) => {
              line.searchError.set(this.errorMessage(error));
              return EMPTY;
            }),
            finalize(() => line.isSearching.set(false)),
          );
        }),
        takeUntil(line.destroyed$),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();

    line.form.controls.deliveryType.valueChanges
      .pipe(takeUntil(line.destroyed$), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.updateShippingRequirement());
  }

  private updateLineValidity(line: ProductLineState): void {
    for (const control of Object.values(line.form.controls)) {
      control.updateValueAndValidity({ emitEvent: false });
    }
    line.form.updateValueAndValidity({ emitEvent: false });
  }

  private resetForm(): void {
    for (const line of this.orderLines()) {
      line.destroyed$.next();
      line.destroyed$.complete();
    }

    this.formPedidoManual.controls.items.clear({ emitEvent: false });
    this.orderLines.set([]);
    this.formPedidoManual.reset(
      {
        name: '',
        lastName: '',
        email: '',
        phone: '',
        document: '',
        scheduledDate: '',
        scheduledDeliveryDate: '',
        items: [],
        shipping: {
          recipient: '',
          address: '',
          complement: '',
          city: '',
          department: '',
          postalCode: '',
          country: 'Colombia',
        },
        payment: {
          method: '',
          transactionReference: '',
        },
      },
      { emitEvent: false },
    );
    this.formPedidoManual.controls.shipping.disable({ emitEvent: false });
    this.shippingRequired.set(false);
    this.submitted.set(false);
    this.isSubmitting.set(false);
    this.submitError.set('');
    this.dateError.set('');
    this.createdOrder.set(null);
    this.addOrderLine();
  }

  private updateShippingRequirement(): void {
    const requiresShipping = this.orderLines().some((line) => {
      if (line.mode() === 'custom') {
        return line.form.controls.deliveryType.value === 'fisico';
      }

      return line.selectedProduct()?.tipo_entrega === 'fisico';
    });

    this.shippingRequired.set(requiresShipping);
    const shipping = this.formPedidoManual.controls.shipping;
    if (requiresShipping) {
      shipping.enable({ emitEvent: false });
      return;
    }

    shipping.reset(
      {
        recipient: '',
        address: '',
        complement: '',
        city: '',
        department: '',
        postalCode: '',
        country: 'Colombia',
      },
      { emitEvent: false },
    );
    shipping.disable({ emitEvent: false });
  }

  private buildPayload(
    values: ReturnType<typeof this.formPedidoManual.getRawValue>,
  ): ManualOrderPayload {
    const items: ManualOrderItem[] = this.orderLines().map((line) => {
      const item = line.form.getRawValue();
      const quantity = Number(item.quantity);

      if (line.mode() === 'custom') {
        return {
          type: 'custom',
          name: item.name.trim(),
          sku: item.sku.trim() || null,
          unit_price: item.unitPrice.trim(),
          quantity,
          delivery_type: item.deliveryType as 'fisico' | 'digital',
        };
      }

      return {
        type: 'catalog',
        product_id: Number(item.productId),
        ...(item.variantId ? { variant_id: Number(item.variantId) } : {}),
        quantity,
      };
    });

    const shipping = values.shipping;
    const payload: ManualOrderPayload = {
      customer: {
        name: values.name.trim(),
        last_name: values.lastName.trim() || null,
        email: values.email.trim(),
        phone: values.phone.trim(),
        document: values.document.trim() || null,
      },
      scheduled_date: values.scheduledDate,
      scheduled_delivery_date: values.scheduledDeliveryDate,
      items,
      payment: {
        method: values.payment.method,
        transaction_reference: values.payment.transactionReference.trim() || null,
      },
    };

    if (this.shippingRequired()) {
      payload.shipping = {
        recipient: shipping.recipient.trim(),
        address: shipping.address.trim(),
        complement: shipping.complement.trim() || null,
        city: shipping.city.trim(),
        department: shipping.department.trim(),
        postal_code: shipping.postalCode.trim() || null,
        country: shipping.country.trim() || 'Colombia',
      };
    }

    return payload;
  }

  private variantLabel(variant: CatalogProductVariant): string {
    const attributes = variant.atributos;
    if (attributes && typeof attributes === 'object') {
      const description = Object.entries(attributes)
        .map(([key, value]) => `${key}: ${String(value)}`)
        .join(', ');
      return description ? `${variant.nombre} (${description})` : variant.nombre;
    }

    return typeof attributes === 'string' && attributes
      ? `${variant.nombre} (${attributes})`
      : variant.nombre;
  }

  private errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return 'No se pudo conectar con la API local. Verifica PHP y MariaDB.';
      }
      if (error.status === 401) {
        return 'La sesión administrativa expiró. Inicia sesión de nuevo.';
      }
      if (error.status === 403) {
        return 'No tienes permiso para consultar productos o registrar pedidos.';
      }

      const body = isRecord(error.error) ? error.error : null;
      const details = body && isRecord(body['error']) ? body['error'] : null;
      if (details && typeof details['message'] === 'string') {
        return details['message'];
      }
    }

    return error instanceof Error
      ? error.message
      : 'No se pudo completar la solicitud. Inténtalo de nuevo.';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
