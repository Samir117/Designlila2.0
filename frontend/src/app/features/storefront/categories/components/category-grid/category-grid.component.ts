import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  DestroyRef,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  inject,
  input,
  signal,
  computed,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { AppSkeletonComponent } from '../../../../../shared/components/atoms/app-skeleton/app-skeleton.component';
import { AppErrorMessageComponent } from '../../../../../shared/components/molecules/app-error-message/app-error-message.component';
import type { CategoriaPublica } from '../../modelos/categoria-publica.models';
import { CategoriasPublicasService } from '../../services/categorias-publicas.service';

@Component({
  selector: 'app-category-grid',
  standalone: true,
  imports: [RouterLink, AppButtonComponent, AppErrorMessageComponent, AppSkeletonComponent],
  templateUrl: './category-grid.component.html',
  styleUrl: './category-grid.component.scss',
})
export class CategoryGridComponent implements OnInit, OnDestroy {
  readonly parentId = input<number | null>(null);
  readonly carousel = input(true);
  readonly categoriasIniciales = input<CategoriaPublica[] | null>(null);
  protected readonly skeletonCards = [1, 2, 3];
  protected readonly categorias = signal<CategoriaPublica[]>([]);
  protected readonly cargando = signal(true);
  protected readonly errorApi = signal<string | null>(null);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly categoriasService = inject(CategoriasPublicasService);
  private readonly mensajeError = inject(MensajeErrorService);
  protected readonly indiceInicio = signal(0);
  protected readonly cantidadVisible = 6;
  protected readonly categoriasFiltradas = computed(() =>
    this.categorias().filter((categoria) => categoria.categoria_padre_id === this.parentId()),
  );

  private temporizador?: ReturnType<typeof setInterval>;

  protected readonly categoriasVisibles = computed(() => {
    const categorias = this.categoriasFiltradas();

    if (categorias.length === 0) {
      return [];
    }

    if (!this.carousel()) return categorias;

    return Array.from({ length: this.cantidadVisible }, (_, offset) => {
      const indice = (this.indiceInicio() + offset) % categorias.length;
      return categorias[indice];
    });
  });
  private iniciarCarrusel(): void {
    if (this.temporizador) {
      clearInterval(this.temporizador);
    }

    this.temporizador = setInterval(() => {
      const total = this.categorias().length;
      const maximo = Math.max(0, total - this.cantidadVisible);

      this.indiceInicio.update((indice) => {
        const siguiente = indice + this.cantidadVisible;
        return siguiente >= this.categorias().length ? 0 : siguiente;
      });
    }, 15000);
  }

  ngOnInit(): void {
    const categoriasIniciales = this.categoriasIniciales();
    if (categoriasIniciales !== null) {
      this.categorias.set(categoriasIniciales);
      this.cargando.set(false);
      return;
    }
    this.cargarCategorias();
  }

  ngOnDestroy(): void {
    if (this.temporizador) {
      clearInterval(this.temporizador);
    }
  }

  protected cargarCategorias(): void {
    this.errorApi.set(null);
    const categoriasIniciales = this.categoriasIniciales();
    if (categoriasIniciales !== null) {
      this.categorias.set(categoriasIniciales);
      this.cargando.set(false);
      return;
    }
    this.cargando.set(true);

    this.categoriasService
      .listarActivas()
      .pipe(
        finalize(() => this.cargando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (categorias) => {
          this.categorias.set(categorias);

          if (
            this.carousel() &&
            isPlatformBrowser(this.platformId) &&
            this.categoriasFiltradas().length > this.cantidadVisible
          ) {
            this.iniciarCarrusel();
          } else if (this.temporizador) {
            clearInterval(this.temporizador);
            this.temporizador = undefined;
            this.indiceInicio.set(0);
          }
        },
        error: (error: unknown) =>
          this.errorApi.set(
            this.mensajeError.obtener(error, {
              conexion:
                'No se pudieron cargar las categorías. Verifica tu conexión e inténtalo nuevamente.',
              servidor: 'No se pudieron cargar las categorías. Inténtalo más tarde.',
              generico: 'No se pudieron cargar las categorías. Inténtalo nuevamente.',
            }),
          ),
      });
  }
}
