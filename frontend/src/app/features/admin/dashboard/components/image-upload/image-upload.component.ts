import { Component, computed, inject, input, output, signal } from '@angular/core';
import { concatMap, finalize, from } from 'rxjs';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import type { ImagenSubida } from '../../modelos/imagen.models';
import { ImagenService } from '../../services/imagen.service';
import { AppIconComponent } from '../../../../../shared/components/atoms/app-icon/app-icon.component';

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_BATCH_FILES = 5;
const MAX_BATCH_BYTES = 25 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function dividirEnLotes(files: File[]): File[][] {
  const batches: File[][] = [];
  let batch: File[] = [];
  let batchBytes = 0;

  for (const file of files) {
    if (batch.length === MAX_BATCH_FILES || batchBytes + file.size > MAX_BATCH_BYTES) {
      batches.push(batch);
      batch = [];
      batchBytes = 0;
    }

    batch.push(file);
    batchBytes += file.size;
  }

  if (batch.length > 0) batches.push(batch);
  return batches;
}

@Component({
  selector: 'app-image-upload',
  standalone: true,
  templateUrl: './image-upload.component.html',
  styleUrl: './image-upload.component.scss',
  imports: [AppIconComponent],
})
export class ImageUploadComponent {
  readonly id = input('image-upload');
  readonly maxFiles = input<number | null>(5);
  readonly showUploadedImages = input(true);
  readonly title = input('Imagen de la categoría');
  readonly loadedMessage = input('Ya puedes guardar la categoría');
  readonly emptyMessage = input('Se guardará en Cloudinary y se mostrará en la categoría');
  readonly imagesUploaded = output<ImagenSubida[]>();
  readonly uploadingChange = output<boolean>();

  protected readonly isUploading = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly uploadedImages = signal<ImagenSubida[]>([]);
  protected readonly hasReachedMaxFiles = computed(() => {
    const maxFiles = this.maxFiles();
    return maxFiles !== null && this.uploadedImages().length >= maxFiles;
  });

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

    const maxFiles = this.maxFiles();
    if (maxFiles !== null && this.uploadedImages().length + files.length > maxFiles) {
      this.errorMessage.set(`Puedes agregar hasta ${maxFiles} imágenes.`);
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
    this.isUploading.set(true);
    this.uploadingChange.emit(true);
    from(dividirEnLotes(files))
      .pipe(
        concatMap((batch) => this.imageService.subirImagenes(batch)),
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
