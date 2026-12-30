import {
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  inject,
  input,
  signal,
  viewChild,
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
export class CategoryGridComponent implements OnInit {
  readonly parentId = input<number | null>(null);
  readonly carousel = input(true);
  readonly categoriasIniciales = input<CategoriaPublica[] | null>(null);
  protected readonly skeletonCards = [1, 2, 3];
  protected readonly categorias = signal<CategoriaPublica[]>([]);
  protected readonly cargando = signal(true);
  protected readonly errorApi = signal<string | null>(null);
  private readonly destroyRef = inject(DestroyRef);
  private readonly categoriasService = inject(CategoriasPublicasService);
  private readonly mensajeError = inject(MensajeErrorService);
  private readonly viewport = viewChild<ElementRef<HTMLDivElement>>('categoryViewport');
  protected readonly categoriasFiltradas = computed(() =>
    this.categorias().filter((categoria) => categoria.categoria_padre_id === this.parentId()),
  );
  protected readonly categoriasVisibles = computed(() => {
    return this.categoriasFiltradas();
  });

  ngOnInit(): void {
    const categoriasIniciales = this.categoriasIniciales();
    if (categoriasIniciales !== null) {
      this.categorias.set(categoriasIniciales);
      this.cargando.set(false);
      return;
    }
    this.cargarCategorias();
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
        next: (categorias) => this.categorias.set(categorias),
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

  protected desplazarCategorias(direccion: -1 | 1): void {
    const viewport = this.viewport()?.nativeElement;
    if (!viewport) return;

    viewport.scrollBy({ left: direccion * viewport.clientWidth * 0.75 });
  }
}
