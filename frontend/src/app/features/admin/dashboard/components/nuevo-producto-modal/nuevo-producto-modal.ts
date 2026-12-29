import {
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { AppInputComponent } from '../../../../../shared/components/atoms/app-input/app-input.component';
import { AppSkeletonComponent } from '../../../../../shared/components/atoms/app-skeleton/app-skeleton.component';
import {
  AppSelectComponent,
  type AppSelectOption,
} from '../../../../../shared/components/atoms/app-select/app-select.component';
import { AppTextareaComponent } from '../../../../../shared/components/atoms/app-textarea/app-textarea.component';
import { AppToggleComponent } from '../../../../../shared/components/atoms/app-toggle/app-toggle.component';
import { AppErrorMessageComponent } from '../../../../../shared/components/molecules/app-error-message/app-error-message.component';
import { AppModalComponent } from '../../../../../shared/components/molecules/app-modal/app-modal.component';
import { requiredTextValidator } from '../../../../../shared/forms/required-text.validator';
import type { ImagenSubida } from '../../modelos/imagen.models';
import type {
  ProductoCreacion,
  ProductoVarianteInput,
  TipoEntregaProducto,
} from '../../modelos/producto.models';
import { CategoriasService } from '../../services/categorias.service';
import { ProductosService } from '../../services/productos.service';
import { ImageUploadComponent } from '../image-upload/image-upload.component';
import { EditorTextoComponent } from '../../../../../shared/components/molecules/editor-texto/editor-texto';
type VarianteForm = FormGroup<{
  sku: FormControl<string>;
  name: FormControl<string>;
  price: FormControl<string>;
  stock: FormControl<string>;
  attributes: FormArray<VarianteAtributoForm>;
}>;

type VarianteAtributoForm = FormGroup<{
  key: FormControl<string>;
  value: FormControl<string>;
}>;

type VarianteDimensionForm = FormGroup<{
  name: FormControl<string>;
  values: FormControl<string>;
}>;

function crearFormularioAtributo(key = '', value = ''): VarianteAtributoForm {
  return new FormGroup({
    key: new FormControl(key, { nonNullable: true }),
    value: new FormControl(value, { nonNullable: true }),
  });
}

function crearFormularioDimension(name = '', values = ''): VarianteDimensionForm {
  return new FormGroup({
    name: new FormControl(name, { nonNullable: true }),
    values: new FormControl(values, { nonNullable: true }),
  });
}

function crearFormularioVariante(
  sku = '',
  name = '',
  attributes: Record<string, string> = {},
): VarianteForm {
  const variantAttributes = Object.entries(attributes).map(([key, value]) =>
    crearFormularioAtributo(key, value),
  );
  return new FormGroup({
    sku: new FormControl(sku, {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(80)],
    }),
    name: new FormControl(name, {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(150)],
    }),
    price: new FormControl('', {
      nonNullable: true,
      validators: [Validators.pattern(/^(0|[1-9][0-9]{0,9})(\.[0-9]{1,2})?$/)],
    }),
    stock: new FormControl('0', {
      nonNullable: true,
      validators: [Validators.pattern(/^\d+$/)],
    }),
    attributes: new FormArray(
      variantAttributes.length ? variantAttributes : [crearFormularioAtributo()],
    ),
  });
}

function claveAtributos(attributes: Record<string, string>): string {
  return JSON.stringify(
    Object.entries(attributes)
      .map(
        ([key, value]) =>
          [key.trim().toLocaleLowerCase(), value.trim().toLocaleLowerCase()] as [string, string],
      )
      .sort(([keyA], [keyB]) => String(keyA).localeCompare(String(keyB))),
  );
}

@Component({
  selector: 'app-nuevo-producto-modal',
  standalone: true,
  imports: [
    EditorTextoComponent,
    AppModalComponent,
    AppButtonComponent,
    AppInputComponent,
    AppSelectComponent,
    AppTextareaComponent,
    AppToggleComponent,
    AppErrorMessageComponent,
    AppSkeletonComponent,
    ImageUploadComponent,
    ReactiveFormsModule,
  ],
  templateUrl: './nuevo-producto-modal.html',
  styleUrl: './nuevo-producto-modal.scss',
})
export class NuevoProductoModal {
  readonly open = input(false);
  readonly close = output<void>();
  readonly saved = output<void>();

  protected readonly isSaving = signal(false);
  protected readonly isUploadingImages = signal(false);
  protected readonly isLoadingCategories = signal(false);
  protected readonly categoryError = signal<string | null>(null);
  protected readonly submitError = signal<string | null>(null);
  protected readonly variantError = signal('');
  protected readonly variantMessage = signal('');
  protected readonly categoryOptions = signal<readonly AppSelectOption[]>([]);
  protected readonly uploadedImages = signal<ImagenSubida[]>([]);
  protected readonly coverImageUrl = signal<string | null>(null);
  protected readonly inventoryModes: readonly AppSelectOption[] = [
    { label: 'Producto simple', value: 'simple' },
    { label: 'Producto con variantes', value: 'variantes' },
  ];
  protected readonly deliveryTypes: readonly AppSelectOption[] = [
    { label: 'Físico', value: 'fisico' },
    { label: 'Digital', value: 'digital' },
  ];

  protected readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(200)],
    }),
    sku: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(80)],
    }),
    slug: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(220),
        Validators.pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
      ],
    }),
    category_ids: new FormControl<string[]>([], { nonNullable: true }),
    short_description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(500)],
    }),
    description: new FormControl('', { nonNullable: true }),
    price: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^(0|[1-9][0-9]{0,9})(\.[0-9]{1,2})?$/)],
    }),
    sale_price: new FormControl('', {
      nonNullable: true,
      validators: [Validators.pattern(/^(0|[1-9][0-9]{0,9})(\.[0-9]{1,2})?$/)],
    }),
    delivery_type: new FormControl<TipoEntregaProducto>('fisico', { nonNullable: true }),
    inventory_mode: new FormControl<'simple' | 'variantes'>('simple', { nonNullable: true }),
    stock_control: new FormControl(true, { nonNullable: true }),
    stock: new FormControl('0', {
      nonNullable: true,
      validators: [Validators.pattern(/^\d+$/)],
    }),
    weight: new FormControl('', {
      nonNullable: true,
      validators: [Validators.pattern(/^\d+(\.\d{1,3})?$/)],
    }),
    featured: new FormControl(false, { nonNullable: true }),
    meta_title: new FormControl('', {
      nonNullable: true,
      validators: [requiredTextValidator, Validators.maxLength(255)],
    }),
    meta_description: new FormControl('', {
      nonNullable: true,
      validators: [requiredTextValidator, Validators.maxLength(320)],
    }),
    variantDimensions: new FormArray<VarianteDimensionForm>([
      crearFormularioDimension('Material'),
      crearFormularioDimension('Talla'),
    ]),
    variants: new FormArray<VarianteForm>([]),
  });

  protected toggleCategory(id: string, checked: boolean): void {
    const control = this.form.controls.category_ids;
    control.setValue(
      checked ? [...control.value, id] : control.value.filter((actual) => actual !== id),
    );
    control.markAsDirty();
  }

  private readonly destroyRef = inject(DestroyRef);
  private readonly imageUploader = viewChild(ImageUploadComponent);
  private readonly categoriesService = inject(CategoriasService);
  private readonly productsService = inject(ProductosService);
  private readonly mensajeError = inject(MensajeErrorService);

  constructor() {
    effect(() => {
      if (!this.open()) return;
      this.resetForm();
      this.loadCategories();
    });

    this.form.controls.delivery_type.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((deliveryType) => {
        if (deliveryType === 'digital') this.form.controls.stock_control.setValue(false);
      });

    this.form.controls.stock_control.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((enabled) => this.actualizarControlesStock(enabled));

    this.form.controls.inventory_mode.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((mode) => {
        if (mode === 'simple') this.variants.disable({ emitEvent: false });
        else this.variants.enable({ emitEvent: false });
        this.actualizarControlesStock(this.form.controls.stock_control.value);
      });
  }

  protected get variants(): FormArray<VarianteForm> {
    return this.form.controls.variants;
  }

  protected get variantDimensions(): FormArray<VarianteDimensionForm> {
    return this.form.controls.variantDimensions;
  }

  protected closeModal(): void {
    if (!this.isSaving() && !this.isUploadingImages()) this.close.emit();
  }

  protected hayCambiosSinGuardar(): boolean {
    return (
      !this.isSaving() &&
      !this.isUploadingImages() &&
      (this.form.dirty ||
        this.variants.length > 0 ||
        this.uploadedImages().length > 0 ||
        this.coverImageUrl() !== null)
    );
  }

  protected addVariant(): void {
    if (this.variants.length >= 100) {
      this.variantError.set('El producto admite hasta 100 variantes en total.');
      return;
    }
    this.variants.push(crearFormularioVariante());
    this.actualizarControlesStock(this.form.controls.stock_control.value);
    this.variantError.set('');
    this.variantMessage.set('');
  }

  protected removeVariant(index: number): void {
    this.variants.removeAt(index);
    this.variantError.set('');
    this.variantMessage.set('');
  }

  protected addVariantDimension(): void {
    this.variantDimensions.push(crearFormularioDimension());
    this.variantError.set('');
  }

  protected removeVariantDimension(index: number): void {
    this.variantDimensions.removeAt(index);
    this.variantError.set('');
  }

  protected addVariantAttribute(variant: VarianteForm): void {
    variant.controls.attributes.push(crearFormularioAtributo());
  }

  protected removeVariantAttribute(variant: VarianteForm, index: number): void {
    variant.controls.attributes.removeAt(index);
  }

  protected generateVariantCombinations(): void {
    this.variantError.set('');
    this.variantMessage.set('');

    const dimensions: Array<{ name: string; values: string[] }> = [];
    for (const dimension of this.variantDimensions.controls) {
      const name = dimension.controls.name.value.trim();
      const rawValues = dimension.controls.values.value.trim();
      if (!name && !rawValues) continue;
      if (!name || !rawValues) {
        this.variantError.set('Completa el nombre y las opciones de cada atributo.');
        return;
      }
      if (name.length > 150) {
        this.variantError.set('El nombre de cada atributo no puede superar 150 caracteres.');
        return;
      }

      const uniqueValues = new Map<string, string>();
      rawValues
        .split(/[,\n;]+/)
        .map((value) => value.trim())
        .filter(Boolean)
        .forEach((value) => uniqueValues.set(value.toLocaleLowerCase(), value));
      const values = [...uniqueValues.values()];
      if (values.length === 0) {
        this.variantError.set(`Escribe al menos una opción para «${name}».`);
        return;
      }
      dimensions.push({ name, values });
    }

    if (dimensions.length === 0) {
      this.variantError.set('Agrega al menos un atributo y sus opciones para generar variantes.');
      return;
    }

    const attributeNames = new Set<string>();
    for (const dimension of dimensions) {
      const normalizedName = dimension.name.toLocaleLowerCase();
      if (attributeNames.has(normalizedName)) {
        this.variantError.set('Cada atributo debe tener un nombre diferente.');
        return;
      }
      attributeNames.add(normalizedName);
    }

    const combinationCount = dimensions.reduce(
      (count, dimension) => count * dimension.values.length,
      1,
    );
    if (combinationCount > 100) {
      this.variantError.set('La combinación supera el límite de 100 variantes del producto.');
      return;
    }

    const combinations = dimensions.reduce<Record<string, string>[]>(
      (current, dimension) =>
        current.flatMap((combination) =>
          dimension.values.map((value) => ({ ...combination, [dimension.name]: value })),
        ),
      [{}],
    );
    const existingCombinations = new Set(
      this.variants.controls.map((variant) => claveAtributos(this.readVariantAttributes(variant))),
    );
    const newCombinations = combinations.filter(
      (combination) => !existingCombinations.has(claveAtributos(combination)),
    );
    if (newCombinations.length + this.variants.length > 100) {
      this.variantError.set('El producto admite hasta 100 variantes en total.');
      return;
    }
    if (newCombinations.length === 0) {
      this.variantMessage.set('Todas esas combinaciones ya están en la lista.');
      return;
    }

    const baseSku = this.form.controls.sku.value.trim();
    if (!baseSku) {
      this.variantError.set(
        'Escribe primero el SKU del producto para generar los SKU de variante.',
      );
      return;
    }
    const usedSkus = new Set(
      this.variants.controls.map((variant) =>
        variant.controls.sku.value.trim().toLocaleLowerCase(),
      ),
    );
    let nextNumber = 1;
    for (const combination of newCombinations) {
      let sku = this.crearSkuVariante(baseSku, nextNumber);
      while (usedSkus.has(sku.toLocaleLowerCase())) {
        nextNumber += 1;
        sku = this.crearSkuVariante(baseSku, nextNumber);
      }
      usedSkus.add(sku.toLocaleLowerCase());
      this.variants.push(
        crearFormularioVariante(
          sku,
          Object.values(combination).join(' / ').slice(0, 150),
          combination,
        ),
      );
      nextNumber += 1;
    }
    this.actualizarControlesStock(this.form.controls.stock_control.value);
    this.variantMessage.set(
      `Se agregaron ${newCombinations.length} variantes. Puedes ajustar cada SKU, precio, stock y atributo.`,
    );
  }

  protected onImagesUploaded(images: ImagenSubida[]): void {
    const currentImages = this.uploadedImages();
    this.uploadedImages.set([...currentImages, ...images]);
    if (!this.coverImageUrl()) {
      this.coverImageUrl.set(currentImages[0]?.url ?? images[0]?.url ?? null);
    }
    this.submitError.set(null);
  }

  protected selectCoverImage(url: string): void {
    if (this.uploadedImages().some((image) => image.url === url)) {
      this.coverImageUrl.set(url);
    }
  }

  protected onImageUploadStateChange(isUploading: boolean): void {
    this.isUploadingImages.set(isUploading);
  }

  protected submit(): void {
    this.submitError.set(null);
    this.variantError.set('');
    this.variantMessage.set('');
    this.form.markAllAsTouched();
    if (this.form.invalid || this.isSaving() || this.isUploadingImages()) return;

    const value = this.form.getRawValue();
    if (value.inventory_mode === 'variantes' && this.variants.length === 0) {
      this.variantError.set('Agrega al menos una variante para este producto.');
      return;
    }

    const variants: ProductoVarianteInput[] = [];
    for (const variant of this.variants.controls) {
      const item = variant.getRawValue();
      const attributes: Record<string, string> = {};
      for (const attribute of variant.controls.attributes.controls) {
        const key = attribute.controls.key.value.trim();
        const attributeValue = attribute.controls.value.value.trim();
        if (!key && !attributeValue) continue;
        if (!key || !attributeValue) {
          this.variantError.set('Completa el nombre y el valor de cada atributo.');
          return;
        }
        if (
          Object.keys(attributes).some(
            (existing) => existing.toLocaleLowerCase() === key.toLocaleLowerCase(),
          )
        ) {
          this.variantError.set('Cada variante debe tener nombres de atributos únicos.');
          return;
        }
        attributes[key] = attributeValue;
      }
      variants.push({
        sku: item.sku.trim(),
        name: item.name.trim(),
        attributes,
        price: item.price.trim() || null,
        stock: value.stock_control ? Number(item.stock || 0) : 0,
      });
    }

    const product: ProductoCreacion = {
      sku: value.sku.trim(),
      name: value.name.trim(),
      slug: value.slug.trim(),
      price: value.price.trim(),
      category_ids: value.category_ids.map(Number),
      description: value.description.trim() || null,
      short_description: value.short_description.trim() || null,
      sale_price: value.sale_price.trim() || null,
      stock_control: value.delivery_type === 'digital' ? false : value.stock_control,
      stock:
        value.stock_control && value.inventory_mode === 'simple' && value.delivery_type === 'fisico'
          ? Number(value.stock || 0)
          : 0,
      weight: value.weight.trim() || null,
      meta_title: value.meta_title.trim() || null,
      meta_description: value.meta_description.trim() || null,
      featured: value.featured,
      inventory_mode: value.inventory_mode,
      delivery_type: value.delivery_type,
      images: this.uploadedImages().map((image, index) => ({
        path: image.url,
        alt: null,
        primary: image.url === this.coverImageUrl(),
        sort_order: index,
      })),
      ...(value.inventory_mode === 'variantes' ? { variants } : {}),
    };

    this.isSaving.set(true);
    this.productsService
      .crearProducto(product)
      .pipe(finalize(() => this.isSaving.set(false)))
      .subscribe({
        next: () => {
          this.saved.emit();
          this.close.emit();
        },
        error: (error: unknown) => this.submitError.set(this.mensajeError.obtener(error)),
      });
  }

  private loadCategories(): void {
    this.categoryError.set(null);
    this.isLoadingCategories.set(true);
    this.categoriesService
      .listarActivas()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoadingCategories.set(false)),
      )
      .subscribe({
        next: (categories) => {
          const activeCategories = categories.filter((category) => category.estado === 1);
          this.categoryOptions.set(
            activeCategories.map((category) => ({
              label: category.nombre,
              value: String(category.id),
            })),
          );
        },
        error: (error: unknown) => this.categoryError.set(this.mensajeError.obtener(error)),
      });
  }

  private resetForm(): void {
    this.form.reset();
    this.variants.clear();
    this.variantDimensions.clear();
    this.variantDimensions.push(crearFormularioDimension('Material'));
    this.variantDimensions.push(crearFormularioDimension('Talla'));
    this.actualizarControlesStock(this.form.controls.stock_control.value);
    this.uploadedImages.set([]);
    this.coverImageUrl.set(null);
    this.isUploadingImages.set(false);
    this.submitError.set(null);
    this.variantError.set('');
    this.variantMessage.set('');
    this.imageUploader()?.reset();
  }

  private readVariantAttributes(variant: VarianteForm): Record<string, string> {
    const attributes: Record<string, string> = {};
    for (const attribute of variant.controls.attributes.controls) {
      const key = attribute.controls.key.value.trim();
      const value = attribute.controls.value.value.trim();
      if (key && value) attributes[key] = value;
    }
    return attributes;
  }

  private crearSkuVariante(baseSku: string, number: number): string {
    const suffix = `-${String(number).padStart(3, '0')}`;
    const prefix = (baseSku || 'VAR').slice(0, 80 - suffix.length).replace(/[-\s]+$/, '');
    return `${prefix}${suffix}`;
  }

  private actualizarControlesStock(enabled: boolean): void {
    const stockControlDisponible = enabled && this.form.controls.delivery_type.value === 'fisico';
    const controlaStockSimple =
      stockControlDisponible && this.form.controls.inventory_mode.value === 'simple';
    if (controlaStockSimple) {
      this.form.controls.stock.enable({ emitEvent: false });
    } else {
      this.form.controls.stock.disable({ emitEvent: false });
    }

    const controlaStockVariantes =
      stockControlDisponible && this.form.controls.inventory_mode.value === 'variantes';
    this.variants.controls.forEach((variant) => {
      if (controlaStockVariantes) {
        variant.controls.stock.enable({ emitEvent: false });
      } else {
        variant.controls.stock.disable({ emitEvent: false });
      }
    });
  }
}
