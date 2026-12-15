import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  DestroyRef,
  OnInit,
  PLATFORM_ID,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { AppSkeletonComponent } from '../../../../../shared/components/atoms/app-skeleton/app-skeleton.component';
import { AppErrorMessageComponent } from '../../../../../shared/components/molecules/app-error-message/app-error-message.component';
import type { BlogResumenPublico } from '../../modelos/blog-publico.models';
import { BlogPublicoService } from '../../services/blog-publico.service';
import { BlogCardComponent } from '../blog-card/blog-card.component';

@Component({
  selector: 'app-blog-list',
  standalone: true,
  imports: [BlogCardComponent, AppButtonComponent, AppErrorMessageComponent, AppSkeletonComponent],
  templateUrl: './blog-list.component.html',
  styleUrl: './blog-list.component.scss',
})
export class BlogListComponent implements OnInit {
  protected readonly articles = signal<BlogResumenPublico[]>([]);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly skeletonCards = [1, 2, 3];

  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly blogService = inject(BlogPublicoService);
  private readonly errorService = inject(MensajeErrorService);

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadArticles();
    }
  }

  protected loadArticles(): void {
    this.errorMessage.set(null);
    this.loading.set(true);

    this.blogService
      .listarPublicados()
      .pipe(finalize(() => this.loading.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (articles) => this.articles.set(articles),
        error: (error: unknown) =>
          this.errorMessage.set(
            this.errorService.obtener(error, {
              conexion: 'No se pudieron cargar los artículos. Verifica tu conexión e inténtalo nuevamente.',
              servidor: 'No se pudieron cargar los artículos. Inténtalo más tarde.',
              generico: 'No se pudieron cargar los artículos. Inténtalo nuevamente.',
            }),
          ),
      });
  }
}
