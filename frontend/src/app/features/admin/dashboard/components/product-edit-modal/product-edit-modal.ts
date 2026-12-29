import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, of, switchMap } from 'rxjs';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { AppInputComponent } from '../../../../../shared/components/atoms/app-input/app-input.component';
import { AppSkeletonComponent } from '../../../../../shared/components/atoms/app-skeleton/app-skeleton.component';
import { type AppSelectOption } from '../../../../../shared/components/atoms/app-select/app-select.component';
import { AppTextareaComponent } from '../../../../../shared/components/atoms/app-textarea/app-textarea.component';
import { AppToggleComponent } from '../../../../../shared/components/atoms/app-toggle/app-toggle.component';
import { AppErrorMessageComponent } from '../../../../../shared/components/molecules/app-error-message/app-error-message.component';
import { AppModalComponent } from '../../../../../shared/components/molecules/app-modal/app-modal.component';
import { requiredTextValidator } from '../../../../../shared/forms/required-text.validator';
import type { ImagenSubida } from '../../modelos/imagen.models';
import type {
  ProductoAdminDetalle,
  ProductoAdminListado,
  ProductoCreacion,
  ProductoVarianteGuardada,
  ProductoVarianteInput,
} from '../../modelos/producto.models';
import { CategoriasService } from '../../services/categorias.service';
import { ImageUploadComponent } from '../image-upload/image-upload.component';
import { ProductosService } from '../../services/productos.service';
import { EditorTextoComponent } from '../../../../../shared/components/molecules/editor-texto/editor-texto';
type VarianteAtributoForm = FormGroup<{
  key: FormControl<string>;
  value: FormControl<string>;
}>;

type VarianteForm = FormGroup<{
  id: FormControl<number | null>;
  sku: FormControl<string>;
  name: FormControl<string>;
  price: FormControl<string>;
  stock: FormControl<number>;
  attributes: FormArray<VarianteAtributoForm>;
}>;

type VarianteDimensionForm = FormGroup<{
  name: FormControl<string>;
  values: FormControl<string>;
}>;

function crearAtributoForm(key = '', value = ''): VarianteAtributoForm {
  return new FormGroup({
    key: new FormControl(key, { nonNullable: true }),
    value: new FormControl(value, { nonNullable: true }),
  });
}

function crearDimensionForm(name = '', values = ''): VarianteDimensionForm {
  return new FormGroup({
    name: new FormControl(name, { nonNullable: true }),
    values: new FormControl(values, { nonNullable: true }),
  });
}

function claveAtributos(attributes: Record<string, string>): string {
  return JSON.stringify(
    Object.entries(attributes)
      .map(
        ([key, value]) =>
          [key.trim().toLocaleLowerCase(), value.trim().toLocaleLowerCase()] as [string, string],
      )
      .sort(([keyA], [keyB]) => keyA.localeCompare(keyB)),
  );
}

function crearVarianteForm(
  variant?: ProductoVarianteGuardada,
  generated?: { sku: string; name: string; attributes: Record<string, string> },
): VarianteForm {
  const attributes = Object.entries(generated?.attributes ?? variant?.atributos ?? {}).map(
    ([key, value]) =>
      crearAtributoForm(
        key,
        typeof value === 'string' ? value : (JSON.stringify(value) ?? String(value)),
      ),
  );

  return new FormGroup({
    id: new FormControl(variant?.id ?? null),
    sku: new FormControl(generated?.sku ?? variant?.sku ?? '', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(80)],
    }),
    name: new FormControl(generated?.name ?? variant?.nombre ?? '', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(150)],
    }),
    price: new FormControl(variant?.precio ?? '', {
      nonNullable: true,
      validators: [Validators.pattern(/^(0|[1-9][0-9]{0,9})(\.[0-9]{1,2})?$/)],
    }),
    stock: new FormControl(variant?.stock ?? variant?.in_stock ?? 0, { nonNullable: true }),
    attributes: new FormArray(attributes),
  });
}

@Component({
  selector: 'app-product-edit-modal',
  standalone: true,
  imports: [
    EditorTextoComponent,
    AppModalComponent,
    AppButtonComponent,
    AppInputComponent,
    AppTextareaComponent,
    AppToggleComponent,
    AppErrorMessageComponent,
    AppSkeletonComponent,
    ImageUploadComponent,
    ReactiveFormsModule,
  ],
  templateUrl: './product-edit-modal.html',
  styleUrl: './product-edit-modal.scss',
})
export class ProductEditModal {
  /**
   *
   */
  protected convertirAVariantes(): void {
    this.detalle.update((actual) =>
      actual ? { ...actual, modo_inventario: 'variantes' } : actual,
    );
    this.addVariant();
  }

  protected toggleCategory(id: string, checked: boolean): void {
    const control = this.form.controls.category_ids;
    control.setValue(
      checked ? [...control.value, id] : control.value.filter((actual) => actual !== id),
    );
    control.markAsDirty();
  }
  readonly open = input(false);
  readonly producto = input<ProductoAdminListado | null>(null);
  readonly close = output<void>();
  readonly saved = output<void>();

  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly isLoadingCategories = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly categoryError = signal<string | null>(null);
  protected readonly categoryOptions = signal<readonly AppSelectOption[]>([]);
  protected readonly detalle = signal<ProductoAdminDetalle | null>(null);
  protected readonly variantError = signal<string | null>(null);
  protected readonly variantMessage = signal<string | null>(null);
  protected readonly galleryImages = signal<Array<{ url: string; alt: string }>>([]);
  protected readonly coverImageUrl = signal<string | null>(null);
  protected readonly imageGalleryChanged = signal(false);
  protected readonly variantStructureChanged = signal(false);
  protected readonly imageUploadError = signal<string | null>(null);
  protected readonly isUploadingImages = signal(false);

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
    stock: new FormControl('0', {
      nonNullable: true,
      validators: [Validators.pattern(/^\d+$/)],
    }),
    weight: new FormControl('', {
      nonNullable: true,
      validators: [Validators.pattern(/^\d+(\.\d{1,3})?$/)],
    }),
    stock_control: new FormControl(true, { nonNullable: true }),
    featured: new FormControl(false, { nonNullable: true }),
    active: new FormControl(false, { nonNullable: true }),
    meta_title: new FormControl('', {
      nonNullable: true,
      validators: [requiredTextValidator, Validators.maxLength(255)],
    }),
    meta_description: new FormControl('', {
      nonNullable: true,
      validators: [requiredTextValidator, Validators.maxLength(320)],
    }),
    variants: new FormArray<VarianteForm>([]),
    variantDimensions: new FormArray<VarianteDimensionForm>([
      crearDimensionForm('Material'),
      crearDimensionForm('Talla'),
    ]),
  });

  private readonly destroyRef = inject(DestroyRef);
  private readonly imageUploader = viewChild(ImageUploadComponent);
  private readonly productsService = inject(ProductosService);
  private readonly categoriesService = inject(CategoriasService);
  private readonly mensajeError = inject(MensajeErrorService);

  constructor() {
    this.form.controls.stock_control.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((enabled) => this.actualizarControlesStock(enabled));

    effect(() => {
      const producto = this.producto();
      if (!this.open() || !producto) return;
      this.errorMessage.set(null);
      this.categoryError.set(null);
      this.variantError.set(null);
      this.variantMessage.set(null);
      this.detalle.set(null);
      this.variants.clear();
      this.resetVariantDimensions();
      this.galleryImages.set([]);
      this.coverImageUrl.set(null);
      this.imageGalleryChanged.set(false);
      this.variantStructureChanged.set(false);
      this.imageUploadError.set(null);
      this.isUploadingImages.set(false);
      untracked(() => this.imageUploader()?.reset());
      this.loadCategories();
      this.loadProduct(producto.id);
    });
  }

  protected closeModal(): void {
    if (!this.isLoading() && !this.isSaving() && !this.isUploadingImages()) this.close.emit();
  }

  protected hayCambiosSinGuardar(): boolean {
    return (
      !this.isLoading() &&
      !this.isSaving() &&
      !this.isUploadingImages() &&
      (this.form.dirty || this.imageGalleryChanged() || this.variantStructureChanged())
    );
  }

  protected get variants(): FormArray<VarianteForm> {
    return this.form.controls.variants;
  }

  protected get variantDimensions(): FormArray<VarianteDimensionForm> {
    return this.form.controls.variantDimensions;
  }

  protected addVariant(): void {
    if (this.variants.length >= 100) {
      this.variantError.set('El producto admite hasta 100 variantes en total.');
      return;
    }
    this.variants.push(crearVarianteForm());
    this.variantStructureChanged.set(true);
    this.actualizarControlesStock(this.form.controls.stock_control.value);
    this.variantError.set(null);
    this.variantMessage.set(null);
  }

  protected removeVariant(index: number): void {
    this.variants.removeAt(index);
    this.variantStructureChanged.set(true);
    this.variantError.set(null);
    this.variantMessage.set(null);
  }

  protected addVariantDimension(): void {
    this.variantDimensions.push(crearDimensionForm());
    this.variantError.set(null);
  }

  protected removeVariantDimension(index: number): void {
    this.variantDimensions.removeAt(index);
    this.variantError.set(null);
  }

  protected generateVariantCombinations(): void {
    this.variantError.set(null);
    this.variantMessage.set(null);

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
        crearVarianteForm(undefined, {
          sku,
          name: Object.values(combination).join(' / ').slice(0, 150),
          attributes: combination,
        }),
      );
      nextNumber += 1;
    }
    this.actualizarControlesStock(this.form.controls.stock_control.value);
    this.variantStructureChanged.set(true);
    this.variantMessage.set(
      `Se agregaron ${newCombinations.length} variantes. Puedes ajustar cada SKU, precio, stock y atributo.`,
    );
  }

  protected addVariantAttribute(variant: VarianteForm): void {
    variant.controls.attributes.push(crearAtributoForm());
    this.variantStructureChanged.set(true);
  }

  protected removeVariantAttribute(variant: VarianteForm, index: number): void {
    variant.controls.attributes.removeAt(index);
    this.variantStructureChanged.set(true);
  }

  protected onImagesUploaded(images: ImagenSubida[]): void {
    const current = this.galleryImages();
    const added = images.map((image) => ({ url: image.url, alt: image.name }));
    this.galleryImages.set([...current, ...added]);
    if (!this.coverImageUrl()) this.coverImageUrl.set(added[0].url);
    this.imageGalleryChanged.set(true);
    this.imageUploadError.set(null);
  }

  protected onImageUploadStateChange(uploading: boolean): void {
    this.isUploadingImages.set(uploading);
  }

  protected selectCover(url: string): void {
    if (this.galleryImages().some((image) => image.url === url)) {
      this.coverImageUrl.set(url);
      this.imageGalleryChanged.set(true);
    }
  }

  protected removeGalleryImage(url: string): void {
    this.galleryImages.update((images) => images.filter((image) => image.url !== url));
    this.imageUploader()?.removeImage(url);
    if (this.coverImageUrl() === url) {
      this.coverImageUrl.set(this.galleryImages()[0]?.url ?? null);
    }
    this.imageGalleryChanged.set(true);
    this.imageUploadError.set(null);
  }

  protected save(): void {
    const current = this.detalle();
    this.errorMessage.set(null);
    this.variantError.set(null);
    this.form.markAllAsTouched();
    if (
      !current ||
      this.form.invalid ||
      this.isSaving() ||
      this.isLoading() ||
      this.isUploadingImages()
    )
      return;

    const value = this.form.getRawValue();
    const variants = current.modo_inventario === 'variantes' ? this.crearPayloadVariantes() : null;
    if (current.modo_inventario === 'variantes' && variants === null) return;

    const payload: ProductoCreacion = {
      sku: value.sku.trim(),
      name: value.name.trim(),
      slug: value.slug.trim(),
      category_ids: value.category_ids.map(Number),
      description: value.description.trim() || null,
      short_description: value.short_description.trim() || null,
      price: value.price.trim(),
      sale_price: value.sale_price.trim() || null,
      stock_control: current.tipo_entrega === 'digital' ? false : value.stock_control,
      stock:
        current.modo_inventario === 'simple' && current.tipo_entrega === 'fisico'
          ? Number(value.stock || 0)
          : 0,
      weight: value.weight.trim() || null,
      meta_title: value.meta_title.trim() || null,
      meta_description: value.meta_description.trim() || null,
      featured: value.featured,
      inventory_mode: current.modo_inventario,
      delivery_type: current.tipo_entrega,
      ...(variants ? { variants } : {}),
      ...(this.imageGalleryChanged()
        ? {
            images: this.galleryImages().map((image, index) => ({
              path: image.url,
              alt: image.alt || null,
              primary: image.url === this.coverImageUrl(),
              sort_order: index,
            })),
          }
        : {}),
    };

    const activeChanged = value.active !== (current.estado === 1);
    this.isSaving.set(true);
    this.productsService
      .editarProducto(current.id, payload)
      .pipe(
        switchMap(() =>
          activeChanged ? this.productsService.cambiarEstado(current.id, value.active) : of(null),
        ),
        finalize(() => this.isSaving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.saved.emit();
          this.close.emit();
        },
        error: (error: unknown) => this.errorMessage.set(this.mensajeError.obtener(error)),
      });
  }

  private loadProduct(id: number): void {
    this.isLoading.set(true);
    this.productsService
      .getProducto(id)
      .pipe(
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (product) => {
          this.detalle.set(product);
          this.variants.clear();
          this.form.reset({
            name: product.nombre,
            sku: product.sku,
            slug: product.slug,
            category_ids: (product.category_ids ?? []).map(String),
            short_description: product.descripcion_corta ?? '',
            description: product.descripcion ?? '',
            price: product.precio,
            sale_price: product.precio_oferta ?? '',
            stock: String(product.stock),
            weight: product.peso ?? '',
            stock_control: product.controlar_stock === 1,
            featured: product.destacado === 1,
            active: product.estado === 1,
            meta_title: product.meta_title ?? '',
            meta_description: product.meta_description ?? '',
          });
          if (product.modo_inventario === 'variantes') {
            const activeVariants = product.variants.filter((variant) => variant.estado !== 0);
            activeVariants.forEach((variant) => this.variants.push(crearVarianteForm(variant)));
            this.loadVariantDimensions(activeVariants);
          }
          this.actualizarControlesStock(product.controlar_stock === 1);
          const gallery = product.images.map((image) => ({
            url: image.ruta,
            alt: image.texto_alternativo ?? '',
          }));
          this.galleryImages.set(gallery);
          this.coverImageUrl.set(
            product.images.find((image) => image.es_principal === 1)?.ruta ??
              gallery[0]?.url ??
              null,
          );
          this.imageGalleryChanged.set(false);
          this.variantStructureChanged.set(false);
        },
        error: (error: unknown) => this.errorMessage.set(this.mensajeError.obtener(error)),
      });
  }

  private crearPayloadVariantes(): ProductoVarianteInput[] | null {
    if (this.variants.length === 0) {
      this.variantError.set('El producto debe tener al menos una variante activa.');
      return null;
    }

    const variants: ProductoVarianteInput[] = [];
    for (const variant of this.variants.controls) {
      const attributes: Record<string, string> = {};
      for (const attribute of variant.controls.attributes.controls) {
        const key = attribute.controls.key.value.trim();
        const value = attribute.controls.value.value.trim();
        if (!key && !value) continue;
        if (!key || !value) {
          this.variantError.set('Completa el nombre y el valor de cada atributo.');
          return null;
        }
        if (Object.hasOwn(attributes, key)) {
          this.variantError.set('Cada variante debe tener nombres de atributos únicos.');
          return null;
        }
        attributes[key] = value;
      }

      const id = variant.controls.id.value;
      variants.push({
        ...(id === null ? {} : { id }),
        sku: variant.controls.sku.value.trim(),
        name: variant.controls.name.value.trim(),
        attributes,
        price: variant.controls.price.value.trim() || null,
        stock: Number(variant.controls.stock.value || 0),
      });
    }
    return variants;
  }

  private actualizarControlesStock(enabled: boolean): void {
    const product = this.detalle();
    const stockControlDisponible = enabled && product?.tipo_entrega === 'fisico';
    const controlaStockSimple = stockControlDisponible && product?.modo_inventario === 'simple';
    if (controlaStockSimple) {
      this.form.controls.stock.enable({ emitEvent: false });
    } else {
      this.form.controls.stock.disable({ emitEvent: false });
    }

    const controlaStockVariantes =
      stockControlDisponible && product?.modo_inventario === 'variantes';
    this.variants.controls.forEach((variant) => {
      if (controlaStockVariantes) {
        variant.controls.stock.enable({ emitEvent: false });
      } else {
        variant.controls.stock.disable({ emitEvent: false });
      }
    });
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

  private loadVariantDimensions(variants: ProductoVarianteGuardada[]): void {
    const valuesByName = new Map<string, { name: string; values: Map<string, string> }>();
    for (const variant of variants) {
      for (const [key, rawValue] of Object.entries(variant.atributos)) {
        const name = key.trim();
        if (!name) continue;
        const value =
          typeof rawValue === 'string'
            ? rawValue.trim()
            : (JSON.stringify(rawValue) ?? String(rawValue)).trim();
        if (!value) continue;
        const normalizedName = name.toLocaleLowerCase();
        let attribute = valuesByName.get(normalizedName);
        if (!attribute) {
          attribute = { name, values: new Map<string, string>() };
          valuesByName.set(normalizedName, attribute);
        }
        attribute.values.set(value.toLocaleLowerCase(), value);
      }
    }

    this.variantDimensions.clear();
    const dimensions = [...valuesByName.values()];
    if (dimensions.length === 0) {
      this.variantDimensions.push(crearDimensionForm('Material'));
      this.variantDimensions.push(crearDimensionForm('Talla'));
      return;
    }
    dimensions.forEach(({ name, values }) =>
      this.variantDimensions.push(crearDimensionForm(name, [...values.values()].join(', '))),
    );
  }

  private resetVariantDimensions(): void {
    this.variantDimensions.clear();
    this.variantDimensions.push(crearDimensionForm('Material'));
    this.variantDimensions.push(crearDimensionForm('Talla'));
  }

  private crearSkuVariante(baseSku: string, number: number): string {
    const suffix = `-${String(number).padStart(3, '0')}`;
    const prefix = baseSku.slice(0, 80 - suffix.length).replace(/[-\s]+$/, '');
    return `${prefix}${suffix}`;
  }

  private loadCategories(): void {
    this.isLoadingCategories.set(true);
    this.categoriesService
      .listarActivas()
      .pipe(
        finalize(() => this.isLoadingCategories.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (categories) =>
          this.categoryOptions.set(
            categories.map((category) => ({
              label: category.nombre,
              value: String(category.id),
            })),
          ),
        error: (error: unknown) => this.categoryError.set(this.mensajeError.obtener(error)),
      });
  }
}
