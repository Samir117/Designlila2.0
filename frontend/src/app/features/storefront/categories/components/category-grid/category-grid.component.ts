import { isPlatformBrowser } from '@angular/common';
import { Component, DestroyRef, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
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
  protected readonly skeletonCards = [1, 2, 3];
  protected readonly categorias = signal<CategoriaPublica[]>([]);
  protected readonly cargando = signal(true);
  protected readonly errorApi = signal<string | null>(null);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly categoriasService = inject(CategoriasPublicasService);
  private readonly mensajeError = inject(MensajeErrorService);

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.cargarCategorias();
    }
  }

  protected cargarCategorias(): void {
    this.errorApi.set(null);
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
}
