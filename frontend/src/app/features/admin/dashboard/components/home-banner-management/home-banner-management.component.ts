import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { DEFAULT_HOME_BANNER } from '../../../../../core/config/home-banner.models';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { AppInputComponent } from '../../../../../shared/components/atoms/app-input/app-input.component';
import { AppTextareaComponent } from '../../../../../shared/components/atoms/app-textarea/app-textarea.component';
import { AppToggleComponent } from '../../../../../shared/components/atoms/app-toggle/app-toggle.component';
import { AppCardComponent } from '../../../../../shared/components/molecules/app-card/app-card.component';
import { AppErrorMessageComponent } from '../../../../../shared/components/molecules/app-error-message/app-error-message.component';
import { AppSkeletonComponent } from '../../../../../shared/components/atoms/app-skeleton/app-skeleton.component';
import { AppPageHeaderComponent } from '../../../../../shared/components/organisms/app-page-header/app-page-header.component';
import type { ImagenSubida } from '../../modelos/imagen.models';
import { HomeBannerAdminService } from '../../services/home-banner-admin.service';
import { ImageUploadComponent } from '../image-upload/image-upload.component';

const CLOUDINARY_IMAGE_URL = /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/.+$/;

@Component({
  selector: 'app-home-banner-management',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    AppButtonComponent,
    AppCardComponent,
    AppErrorMessageComponent,
    AppInputComponent,
    AppPageHeaderComponent,
    AppSkeletonComponent,
    AppTextareaComponent,
    AppToggleComponent,
    ImageUploadComponent,
  ],
  templateUrl: './home-banner-management.component.html',
  styleUrl: './home-banner-management.component.scss',
})
export class HomeBannerManagementComponent implements OnInit {
  private readonly service = inject(HomeBannerAdminService);
  private readonly mensajeError = inject(MensajeErrorService);

  protected readonly cargando = signal(true);
  protected readonly listoParaGuardar = signal(false);
  protected readonly guardando = signal(false);
  protected readonly subiendoImagen = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly confirmacion = signal<string | null>(null);

  protected readonly formulario = new FormGroup({
    image_url: new FormControl(DEFAULT_HOME_BANNER.image_url, {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(CLOUDINARY_IMAGE_URL)],
    }),
    image_alt: new FormControl(DEFAULT_HOME_BANNER.image_alt, {
      nonNullable: true,
      validators: [Validators.maxLength(250)],
    }),
    show_content: new FormControl(DEFAULT_HOME_BANNER.show_content, { nonNullable: true }),
    title: new FormControl(DEFAULT_HOME_BANNER.title, {
      nonNullable: true,
      validators: [Validators.maxLength(180)],
    }),
    description: new FormControl(DEFAULT_HOME_BANNER.description, {
      nonNullable: true,
      validators: [Validators.maxLength(600)],
    }),
  });

  ngOnInit(): void {
    this.service
      .cargar()
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (settings) => {
          this.formulario.setValue(settings);
          this.listoParaGuardar.set(true);
        },
        error: (error: unknown) => {
          this.error.set(
            this.mensajeError.obtener(error, {
              generico: 'No se pudo cargar el banner. Inténtalo de nuevo.',
            }),
          );
        },
      });
  }

  protected imagenSubida(images: ImagenSubida[]): void {
    const image = images[0];
    if (!image) {
      return;
    }

    this.formulario.controls.image_url.setValue(image.url);
    this.confirmacion.set(null);
  }

  protected guardar(): void {
    if (
      !this.listoParaGuardar() ||
      this.formulario.invalid ||
      this.guardando() ||
      this.subiendoImagen()
    ) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.error.set(null);
    this.confirmacion.set(null);
    this.guardando.set(true);

    this.service
      .guardar(this.formulario.getRawValue())
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe({
        next: () => this.confirmacion.set('Banner actualizado. No necesitas volver a desplegar.'),
        error: (error: unknown) =>
          this.error.set(
            this.mensajeError.obtener(error, {
              generico: 'No se pudieron guardar los cambios del banner.',
            }),
          ),
      });
  }
}
