import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { AppPageHeaderComponent } from '../../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { AppCardComponent } from '../../../../../shared/components/molecules/app-card/app-card.component';
import { AppInputComponent } from '../../../../../shared/components/atoms/app-input/app-input.component';
import { AppSkeletonComponent } from '../../../../../shared/components/atoms/app-skeleton/app-skeleton.component';
import type { ImagenSubida } from '../../modelos/imagen.models';
import { ImageUploadComponent } from '../image-upload/image-upload.component';
import { CategoriasService } from '../../services/categorias.service';
import { AppTableComponent } from '../../../../../shared/components/molecules/app-table/app-table.component';
import type { CategoriaGuardada } from '../../modelos/categoria.models';
import { AppBadgeComponent } from '../../../../../shared/components/atoms/app-badge/app-badge.component';
import { CategoriaEditModalComponent } from '../categoria-edit-modal/categoria-edit-modal.component';
import { AppAlertService } from '../../../../../shared/services/app-alert.service';
import {
  AppSelectComponent,
  type AppSelectOption,
} from '../../../../../shared/components/atoms/app-select/app-select.component';
import { requiredTextValidator } from '../../../../../shared/forms/required-text.validator';
@Component({
  selector: 'app-categoria-management',
  imports: [
    AppPageHeaderComponent,
    AppButtonComponent,
    AppCardComponent,
    AppInputComponent,
    AppSelectComponent,
    ImageUploadComponent,
    ReactiveFormsModule,
    AppTableComponent,
    AppBadgeComponent,
    AppSkeletonComponent,
    CategoriaEditModalComponent,
  ],
  templateUrl: './categoria-management.html',
  styleUrl: './categoria-management.scss',
})
export class CategoriaManagement {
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
  });
  protected readonly columnasCategorias = [
    'Nombre',
    'Categoría padre',
    'Slug',
    'Descripcion',
    'Titulo Meta',
    'Descripcion Meta',
    'Estado',
    'Acciones',
  ];
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly successMessage = signal('');
  protected readonly categoriaEnEdicion = signal<CategoriaGuardada | null>(null);
  protected readonly editando = signal(false);
  private readonly imageUploader = viewChild(ImageUploadComponent);
  protected readonly categorias = signal<CategoriaGuardada[]>([]);
  protected readonly opcionesCategoriasPadre = computed<readonly AppSelectOption[]>(() =>
    this.categorias()
      .filter((categoria) => categoria.categoria_padre_id === null && categoria.estado === 1)
      .map((categoria) => ({
        value: String(categoria.id),
        label: categoria.nombre,
      })),
  );
  protected readonly cargandoCategorias = signal(false);
  private readonly categoriasService = inject(CategoriasService);
  private readonly mensajeError = inject(MensajeErrorService);
  private readonly alerts = inject(AppAlertService);
  protected readonly errorCategorias = signal<string | null>(null);
  protected setCategoryImage(images: ImagenSubida[]): void {
    this.form.controls.image.setValue(images[0]?.url ?? '');
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  ngOnInit(): void {
    this.cargarCategorias();
  }
  protected guardar(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
    this.form.markAllAsTouched();
    if (this.form.invalid || this.isSaving()) {
      return;
    }

    const value = this.form.getRawValue();
    this.isSaving.set(true);
    this.categoriasService
      .crear({
        name: value.name.trim(),
        slug: value.slug.trim(),
        description: value.description.trim() || null,
        meta_title: value.meta_title.trim() || null,
        image: value.image || null,
        meta_description: value.meta_description.trim() || null,
        parent_id: value.parent_id ? Number(value.parent_id) : null,
      })
      .pipe(finalize(() => this.isSaving.set(false)))
      .subscribe({
        next: () => {
          this.successMessage.set('La categoría se creó correctamente.');
          this.form.reset();
          this.imageUploader()?.reset();
          this.cargarCategorias();
        },
        error: (error: unknown) => this.errorMessage.set(this.mensajeError.obtener(error)),
      });
  }

  protected nombreCategoriaPadre(categoria: CategoriaGuardada): string {
    if (categoria.categoria_padre_id === null) return '—';
    return (
      this.categorias().find((item) => item.id === categoria.categoria_padre_id)?.nombre ?? '—'
    );
  }

  protected abrirEdicion(categoria: CategoriaGuardada): void {
    this.successMessage.set('');
    this.categoriaEnEdicion.set(categoria);
    this.editando.set(true);
  }

  protected cerrarEdicion(): void {
    this.editando.set(false);
    this.categoriaEnEdicion.set(null);
  }

  protected categoriaActualizada(actualizada: CategoriaGuardada): void {
    this.categorias.update((lista) =>
      lista.map((item) => (item.id === actualizada.id ? actualizada : item)),
    );
    this.cerrarEdicion();
    this.alerts.success('La categoría se actualizó correctamente.');
  }

  private cargarCategorias(): void {
    this.errorCategorias.set(null);
    this.cargandoCategorias.set(true);

    this.categoriasService.listarCategorias().subscribe({
      next: (categorias) => {
        this.categorias.set(categorias);
        this.cargandoCategorias.set(false);
      },
      error: (error: unknown) => {
        this.cargandoCategorias.set(false);
        this.errorCategorias.set(this.mensajeError.obtener(error));
      },
    });
  }
}
