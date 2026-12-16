import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, finalize, map } from 'rxjs';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { AppErrorMessageComponent } from '../../../../../shared/components/molecules/app-error-message/app-error-message.component';
import { AppAlertService } from '../../../../../shared/services/app-alert.service';
import type { ImagenSubida } from '../../modelos/imagen.models';
import type {
  ArticuloBlogAdmin,
  ArticuloBlogAdminDetalle,
  ArticuloBlogInput,
  EstadoArticuloBlog,
} from '../../modelos/blog-admin.models';
import { BlogAdminService } from '../../services/blog-admin.service';
import { ImageUploadComponent } from '../image-upload/image-upload.component';

const ARTICULOS_POR_PAGINA = 10;

@Component({
  selector: 'app-blogs-management',
  standalone: true,
  templateUrl: './blogs-management.component.html',
  styleUrl: './blogs-management.component.scss',
  imports: [
    DatePipe,
    RouterLink,
    ReactiveFormsModule,
    AppButtonComponent,
    AppErrorMessageComponent,
    ImageUploadComponent,
  ],
})
export class BlogsManagementComponent implements OnInit {
  @ViewChild(ImageUploadComponent) private imageUpload?: ImageUploadComponent;

  protected readonly articulos = signal<ArticuloBlogAdmin[]>([]);
  protected readonly pagina = signal(1);
  protected readonly totalArticulos = signal(0);
  protected readonly cargandoArticulos = signal(true);
  protected readonly errorArticulos = signal<string | null>(null);
  protected readonly articuloSeleccionado = signal<number | null>(null);
  protected readonly editorAbierto = signal(false);
  protected readonly cargandoDetalle = signal(false);
  protected readonly guardando = signal(false);
  protected readonly subiendoPortada = signal(false);
  protected readonly errorEditor = signal<string | null>(null);
  protected readonly estadosOpciones: readonly { value: string; label: string }[] = [
    { value: '', label: 'Todos los estados' },
    { value: 'borrador', label: 'Borradores' },
    { value: 'publicado', label: 'Publicados' },
    { value: 'programado', label: 'Programados' },
  ];
  protected readonly busqueda = new FormControl('', { nonNullable: true });
  protected readonly filtroEstado = new FormControl<EstadoArticuloBlog | ''>('', {
    nonNullable: true,
  });
  protected readonly fechaMinimaProgramacion = fechaLocalParaEntrada(new Date());
  protected readonly totalPaginas = computed(() =>
    Math.max(1, Math.ceil(this.totalArticulos() / ARTICULOS_POR_PAGINA)),
  );
  protected readonly formulario = new FormGroup(
    {
      title: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(200)],
      }),
      slug: new FormControl('', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.maxLength(220),
          Validators.pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
        ],
      }),
      excerpt: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(500)] }),
      content: new FormControl('', {
        nonNullable: true,
        validators: [Validators.maxLength(1_000_000)],
      }),
      category: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(120)] }),
      tags: new FormControl('', {
        nonNullable: true,
        validators: [validarEtiquetas],
      }),
      cover_image: new FormControl('', {
        nonNullable: true,
        validators: [Validators.maxLength(500)],
      }),
      cover_image_alt: new FormControl('', {
        nonNullable: true,
        validators: [Validators.maxLength(255)],
      }),
      meta_title: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(255)],
      }),
      meta_description: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(320)],
      }),
      status: new FormControl<EstadoArticuloBlog>('borrador', { nonNullable: true }),
      published_at: new FormControl('', { nonNullable: true }),
    },
    { validators: validarArticulo },
  );

  private readonly destroyRef = inject(DestroyRef);
  private readonly blogService = inject(BlogAdminService);
  private readonly errorService = inject(MensajeErrorService);
  private readonly alertas = inject(AppAlertService);
  private solicitudArticulos = 0;
  private solicitudDetalle = 0;

  ngOnInit(): void {
    this.cargarArticulos(1);
    this.conectarFiltros();
    this.conectarSugerenciasSeo();
  }

  protected cambiarEstadoSubida(subiendo: boolean): void {
    this.subiendoPortada.set(subiendo);
  }

  protected cargarArticulos(pagina = this.pagina()): void {
    const solicitud = ++this.solicitudArticulos;
    this.errorArticulos.set(null);
    this.cargandoArticulos.set(true);

    this.blogService
      .listar(pagina, ARTICULOS_POR_PAGINA, this.busqueda.value.trim(), this.filtroEstado.value)
      .pipe(
        finalize(() => {
          if (solicitud === this.solicitudArticulos) this.cargandoArticulos.set(false);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (respuesta) => {
          if (solicitud !== this.solicitudArticulos) return;
          this.articulos.set(respuesta.items);
          this.totalArticulos.set(respuesta.pagination.total);
          this.pagina.set(respuesta.pagination.page);
        },
        error: (error: unknown) => {
          if (solicitud !== this.solicitudArticulos) return;
          this.errorArticulos.set(
            this.errorService.obtener(error, {
              conexion:
                'No se pudieron cargar los artículos. Verifica tu conexión e inténtalo de nuevo.',
              sinPermiso: 'Tu cuenta no tiene permiso para gestionar el blog.',
              servidor: 'No se pudieron cargar los artículos. Inténtalo más tarde.',
              generico: 'No se pudieron cargar los artículos. Inténtalo de nuevo.',
            }),
          );
        },
      });
  }

  protected abrirNuevoArticulo(): void {
    this.solicitudDetalle++;
    this.cargandoDetalle.set(false);
    this.imageUpload?.reset();
    this.articuloSeleccionado.set(null);
    this.errorEditor.set(null);
    this.restablecerFormulario();
    this.editorAbierto.set(true);
  }

  protected editarArticulo(articulo: ArticuloBlogAdmin): void {
    const solicitud = ++this.solicitudDetalle;
    this.imageUpload?.reset();
    this.restablecerFormulario();
    this.articuloSeleccionado.set(articulo.id);
    this.errorEditor.set(null);
    this.editorAbierto.set(true);
    this.cargandoDetalle.set(true);

    this.blogService
      .obtener(articulo.id)
      .pipe(
        finalize(() => {
          if (solicitud === this.solicitudDetalle) this.cargandoDetalle.set(false);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (detalle) => {
          if (solicitud === this.solicitudDetalle) this.cargarDetalleEnFormulario(detalle);
        },
        error: (error: unknown) => {
          if (solicitud === this.solicitudDetalle) {
            this.errorEditor.set(this.mensajeErrorGuardar(error));
          }
        },
      });
  }

  protected cerrarEditor(): void {
    if (this.guardando() || this.subiendoPortada()) return;

    this.solicitudDetalle++;
    this.cargandoDetalle.set(false);
    this.editorAbierto.set(false);
    this.articuloSeleccionado.set(null);
    this.errorEditor.set(null);
    this.imageUpload?.reset();
  }

  protected guardarArticulo(): void {
    if (this.guardando() || this.subiendoPortada()) return;

    this.formulario.markAllAsTouched();
    this.errorEditor.set(null);
    if (this.formulario.invalid) return;

    const valor = this.formulario.getRawValue();
    const articulo: ArticuloBlogInput = {
      title: valor.title.trim(),
      slug: valor.slug.trim(),
      excerpt: valor.excerpt.trim() || null,
      content: valor.content,
      category: valor.category.trim() || null,
      tags: valor.tags
        .split(',')
        .map((etiqueta) => etiqueta.trim())
        .filter(Boolean),
      cover_image: valor.cover_image.trim() || null,
      cover_image_alt: valor.cover_image_alt.trim() || null,
      meta_title: valor.meta_title.trim() || null,
      meta_description: valor.meta_description.trim() || null,
      status: valor.status,
      published_at: valor.status === 'programado' ? valor.published_at : null,
    };
    const id = this.articuloSeleccionado();
    this.guardando.set(true);

    const guardar =
      id === null ? this.blogService.crear(articulo) : this.blogService.actualizar(id, articulo);

    guardar
      .pipe(
        finalize(() => this.guardando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.guardando.set(false);
          this.alertas.success(
            id === null
              ? 'El artículo se creó correctamente.'
              : 'El artículo se actualizó correctamente.',
          );
          this.cerrarEditor();
          this.cargarArticulos(1);
        },
        error: (error: unknown) => this.errorEditor.set(this.mensajeErrorGuardar(error)),
      });
  }

  protected guardarPortada(images: ImagenSubida[]): void {
    const imagen = images.at(-1);
    if (imagen) this.formulario.controls.cover_image.setValue(imagen.url);
  }

  protected quitarPortada(): void {
    this.imageUpload?.reset();
    this.formulario.controls.cover_image.setValue('');
    this.formulario.controls.cover_image_alt.setValue('');
  }

  protected cambiarPagina(delta: number): void {
    const siguiente = this.pagina() + delta;
    if (siguiente < 1 || siguiente > this.totalPaginas()) return;
    this.cargarArticulos(siguiente);
  }

  protected estadoLegible(estado: EstadoArticuloBlog): string {
    switch (estado) {
      case 'borrador':
        return 'Borrador';
      case 'publicado':
        return 'Publicado';
      case 'programado':
        return 'Programado';
    }
  }

  protected longitudMetaTitulo(): number {
    return this.formulario.controls.meta_title.value.length;
  }

  protected longitudMetaDescripcion(): number {
    return this.formulario.controls.meta_description.value.length;
  }

  private conectarFiltros(): void {
    this.busqueda.valueChanges
      .pipe(
        debounceTime(300),
        map((valor) => valor.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.cargarArticulos(1));

    this.filtroEstado.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.cargarArticulos(1));
  }

  private conectarSugerenciasSeo(): void {
    this.formulario.controls.title.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((titulo) => {
        if (!this.formulario.controls.slug.dirty) {
          this.formulario.controls.slug.setValue(generarSlug(titulo));
        }
        if (!this.formulario.controls.meta_title.dirty) {
          this.formulario.controls.meta_title.setValue(titulo.slice(0, 255));
        }
      });

    this.formulario.controls.excerpt.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((resumen) => {
        if (!this.formulario.controls.meta_description.dirty) {
          this.formulario.controls.meta_description.setValue(resumen.trim().slice(0, 320));
        }
      });
  }

  private cargarDetalleEnFormulario(articulo: ArticuloBlogAdminDetalle): void {
    this.formulario.patchValue(
      {
        title: articulo.title,
        slug: articulo.slug,
        excerpt: articulo.excerpt ?? '',
        content: articulo.content,
        category: articulo.category ?? '',
        tags: articulo.tags.join(', '),
        cover_image: articulo.cover_image ?? '',
        cover_image_alt: articulo.cover_image_alt ?? '',
        meta_title: articulo.meta_title ?? '',
        meta_description: articulo.meta_description ?? '',
        status: articulo.status,
        published_at: fechaParaEntrada(articulo.published_at),
      },
      { emitEvent: false },
    );
    this.formulario.markAsPristine();
    this.formulario.markAsUntouched();
    this.formulario.controls.slug.markAsDirty();
    if (articulo.meta_title) this.formulario.controls.meta_title.markAsDirty();
    if (articulo.meta_description) this.formulario.controls.meta_description.markAsDirty();
  }

  private restablecerFormulario(): void {
    this.formulario.reset({
      title: '',
      slug: '',
      excerpt: '',
      content: '',
      category: '',
      tags: '',
      cover_image: '',
      cover_image_alt: '',
      meta_title: '',
      meta_description: '',
      status: 'borrador',
      published_at: '',
    });
    this.formulario.markAsPristine();
    this.formulario.markAsUntouched();
  }

  private mensajeErrorGuardar(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 409) {
      return 'Ya existe un artículo con esa dirección web. Cambia el slug y vuelve a guardar.';
    }
    if (error instanceof HttpErrorResponse && error.status === 422) {
      return 'Revisa el contenido, la fecha de publicación y los campos SEO antes de guardar.';
    }

    return this.errorService.obtener(error, {
      conexion: 'No se pudo guardar el artículo. Verifica tu conexión e inténtalo de nuevo.',
      sinPermiso: 'Tu cuenta no tiene permiso para gestionar el blog.',
      servidor: 'No se pudo guardar el artículo. Inténtalo más tarde.',
      generico: 'No se pudo guardar el artículo. Revisa los campos e inténtalo de nuevo.',
    });
  }
}

function generarSlug(titulo: string): string {
  return titulo
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 220)
    .replace(/-+$/g, '');
}

function validarEtiquetas(control: AbstractControl): ValidationErrors | null {
  const valor = typeof control.value === 'string' ? control.value : '';
  const etiquetas = valor
    .split(',')
    .map((etiqueta: string) => etiqueta.trim())
    .filter(Boolean);

  if (etiquetas.length > 20) return { maxEtiquetas: true };
  if (etiquetas.some((etiqueta: string) => etiqueta.length > 50)) return { etiquetaLarga: true };
  return null;
}

function validarArticulo(control: AbstractControl): ValidationErrors | null {
  const status = control.get('status')?.value;
  const content = control.get('content')?.value;
  const publishedAt = control.get('published_at')?.value;
  const coverImage = control.get('cover_image')?.value;
  const coverAlt = control.get('cover_image_alt')?.value;
  const errors: ValidationErrors = {};

  if (status !== 'borrador' && (typeof content !== 'string' || content.trim() === '')) {
    errors['contenidoRequerido'] = true;
  }
  if (status === 'programado') {
    if (typeof publishedAt !== 'string' || publishedAt === '') {
      errors['fechaProgramadaRequerida'] = true;
    } else if (new Date(publishedAt).getTime() <= Date.now()) {
      errors['fechaProgramadaFutura'] = true;
    }
  }
  if (
    typeof coverImage === 'string' &&
    coverImage !== '' &&
    (typeof coverAlt !== 'string' || coverAlt.trim() === '')
  ) {
    errors['altPortadaRequerido'] = true;
  }

  return Object.keys(errors).length > 0 ? errors : null;
}

function fechaLocalParaEntrada(fecha: Date): string {
  return new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function fechaParaEntrada(fecha: string | null): string {
  return fecha ? fecha.replace(' ', 'T').slice(0, 16) : '';
}
