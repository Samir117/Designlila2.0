import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AdministradorApiService } from '../../../../core/api/administrador-api.service';
import type { ImagenSubida } from '../modelos/imagen.models';

@Injectable({ providedIn: 'root' })
export class ImagenService {
  private readonly adminApi = inject(AdministradorApiService);

  subirImagenes(files: File[]): Observable<ImagenSubida[]> {
    const formData = new FormData();
    files.forEach((file) => formData.append('files[]', file, file.name));

    return this.adminApi.postFormData<ImagenSubida[]>('/admin/media/images', formData);
  }
}
