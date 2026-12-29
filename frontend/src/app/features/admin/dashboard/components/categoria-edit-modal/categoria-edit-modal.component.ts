import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { AppInputComponent } from '../../../../../shared/components/atoms/app-input/app-input.component';
import { AppModalComponent } from '../../../../../shared/components/molecules/app-modal/app-modal.component';
import type { CategoriaEdicion, CategoriaGuardada } from '../../modelos/categoria.models';
import type { ImagenSubida } from '../../modelos/imagen.models';
import { CategoriasService } from '../../services/categorias.service';
import { ImageUploadComponent } from '../image-upload/image-upload.component';
import { AppToggleComponent } from '../../../../../shared/components/atoms/app-toggle/app-toggle.component';
import {
  AppSelectComponent,
  type AppSelectOption,
} from '../../../../../shared/components/atoms/app-select/app-select.component';
import { requiredTextValidator } from '../../../../../shared/forms/required-text.validator';

@Component({
  selector: 'app-categoria-edit-modal',
  standalone: true,
  imports: [
    AppModalComponent,
    AppButtonComponent,
    AppInputComponent,
    AppSelectComponent,
    AppToggleComponent,
    ImageUploadComponent,
    ReactiveFormsModule,
  ],
  templateUrl: './categoria-edit-modal.component.html',
  styleUrl: './categoria-edit-modal.component.scss',
})
export class CategoriaEditModalComponent {
  readonly open = input(false);
  readonly categoria = input<CategoriaGuardada | null>(null);
  readonly categorias = input<CategoriaGuardada[]>([]);
  readonly close = output<void>();
  readonly saved = output<CategoriaGuardada>();

  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal('');
  private readonly imageUploader = viewChild(ImageUploadComponent);
  private readonly categoriasService = inject(CategoriasService);
  private readonly mensajeError = inject(MensajeErrorService);

  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    slug: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    description: new FormControl('', { nonNullable: true }),
    image: new FormControl('', { nonNullable: true }),
    parent_id: new FormControl('', { nonNullable: true }),
    meta_title: new FormControl('', {
      nonNullable: true,
      validators: [requiredTextValidator, Validators.maxLength(255)],
    }),
    meta_description: new FormControl('', {
      nonNullable: true,
      validators: [requiredTextValidator, Validators.maxLength(320)],
    }),
    active: new FormControl(false, { nonNullable: true }),
  });
  protected readonly tieneSubcategorias = computed(() => {
    const categoria = this.categoria();
    return (
      !!categoria && this.categorias().some((item) => item.categoria_padre_id === categoria.id)
    );
  });
  protected readonly opcionesCategoriasPadre = computed<readonly AppSelectOption[]>(() => {
    const categoria = this.categoria();
    if (!categoria || this.tieneSubcategorias()) return [];
    return this.categorias()
      .filter(
        (item) => item.id !== categoria.id && item.categoria_padre_id === null && item.estado === 1,
      )
      .map((item) => ({ value: String(item.id), label: item.nombre }));
  });

  constructor() {
    effect(() => {
      const categoria = this.categoria();
      if (!this.open() || !categoria) return;
      this.errorMessage.set('');
      this.form.reset({
        name: categoria.nombre,
        slug: categoria.slug,
        description: categoria.descripcion ?? '',
        image: categoria.imagen ?? '',
        parent_id:
          categoria.categoria_padre_id === null ? '' : String(categoria.categoria_padre_id),
        meta_title: categoria.meta_title ?? '',
        meta_description: categoria.meta_description ?? '',
        active: categoria.estado === 1,
      });
      this.imageUploader()?.reset();
    });
  }

  protected closeModal(): void {
    if (!this.isSaving()) this.close.emit();
  }

  protected hayCambiosSinGuardar(): boolean {
    return !this.isSaving() && this.form.dirty;
  }

  protected setCategoryImage(images: ImagenSubida[]): void {
    this.form.controls.image.setValue(images[0]?.url ?? '');
    this.form.controls.image.markAsDirty();
    this.errorMessage.set('');
  }

  protected save(): void {
    const categoria = this.categoria();
    this.errorMessage.set('');
    this.form.markAllAsTouched();
    if (!categoria || this.form.invalid || this.isSaving()) return;

    const value = this.form.getRawValue();
    const payload: CategoriaEdicion = {
      name: value.name.trim(),
      slug: value.slug.trim(),
      description: value.description.trim() || null,
      image: value.image || null,
      meta_title: value.meta_title.trim() || null,
      meta_description: value.meta_description.trim() || null,
      active: value.active,
      parent_id: value.parent_id ? Number(value.parent_id) : null,
    };

    this.isSaving.set(true);
    this.categoriasService
      .editarCategoria(categoria.id, payload)
      .pipe(finalize(() => this.isSaving.set(false)))
      .subscribe({
        next: (actualizada) => {
          this.saved.emit(actualizada);
          this.close.emit();
        },
        error: (error: unknown) => this.errorMessage.set(this.mensajeError.obtener(error)),
      });
  }
}
