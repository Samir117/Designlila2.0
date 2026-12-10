import { Component, inject, input, output, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import type { ImagenSubida } from '../../modelos/imagen.models';
import { ImagenService } from '../../services/imagen.service';
import { AppIconComponent } from '../../../../../shared/components/atoms/app-icon/app-icon.component';

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_BATCH_BYTES = 25 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

@Component({
  selector: 'app-image-upload',
  standalone: true,
  templateUrl: './image-upload.component.html',
  styleUrl: './image-upload.component.scss',
  imports: [AppIconComponent],
})
export class ImageUploadComponent {
  readonly id = input('image-upload');
  readonly maxFiles = input(5);
  readonly showUploadedImages = input(true);
  readonly title = input('Imagen de la categoría');
  readonly loadedMessage = input('Ya puedes guardar la categoría');
  readonly emptyMessage = input('Se guardará en Cloudinary y se mostrará en la categoría');
  readonly imagesUploaded = output<ImagenSubida[]>();
  readonly uploadingChange = output<boolean>();

  protected readonly isUploading = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly uploadedImages = signal<ImagenSubida[]>([]);

  private readonly imageService = inject(ImagenService);
  private readonly mensajeError = inject(MensajeErrorService);

  reset(): void {
    this.uploadedImages.set([]);
    this.errorMessage.set('');
  }

  removeImage(url: string): void {
    this.uploadedImages.update((images) => images.filter((image) => image.url !== url));
  }

  protected handleSelection(event: Event): void {
    const inputElement = event.target;
    if (!(inputElement instanceof HTMLInputElement)) {
      return;
    }

    const files = Array.from(inputElement.files ?? []);
    inputElement.value = '';
    this.errorMessage.set('');
    if (files.length === 0) {
      return;
    }

    if (this.uploadedImages().length + files.length > this.maxFiles()) {
      this.errorMessage.set(`Puedes agregar hasta ${this.maxFiles()} imágenes.`);
      return;
    }
    if (files.some((file) => file.size < 1 || file.size > MAX_FILE_BYTES)) {
      this.errorMessage.set('Cada imagen debe pesar como máximo 10 MiB y no estar vacía.');
      return;
    }
    if (files.some((file) => file.type !== '' && !ALLOWED_TYPES.has(file.type))) {
      this.errorMessage.set('Elige imágenes JPG, PNG o WebP.');
      return;
    }
    if (files.reduce((total, file) => total + file.size, 0) > MAX_BATCH_BYTES) {
      this.errorMessage.set('El tamaño total de esta carga no puede superar 25 MiB.');
      return;
    }

    this.isUploading.set(true);
    this.uploadingChange.emit(true);
    this.imageService
      .subirImagenes(files)
      .pipe(
        finalize(() => {
          this.isUploading.set(false);
          this.uploadingChange.emit(false);
        }),
      )
      .subscribe({
        next: (images) => {
          this.uploadedImages.update((current) => [...current, ...images]);
          this.imagesUploaded.emit(images);
        },
        error: (error: unknown) => {
          this.errorMessage.set(this.mensajeError.obtener(error));
        },
      });
  }
}
