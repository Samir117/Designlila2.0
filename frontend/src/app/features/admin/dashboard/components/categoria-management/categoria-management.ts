import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { AppPageHeaderComponent } from '../../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { AppCardComponent } from '../../../../../shared/components/molecules/app-card/app-card.component';
import { AppInputComponent } from '../../../../../shared/components/atoms/app-input/app-input.component';
import type { ImagenSubida } from '../../modelos/imagen.models';
import { ImageUploadComponent } from '../image-upload/image-upload.component';

@Component({
  selector: 'app-categoria-management',
  imports: [
    AppPageHeaderComponent,
    AppButtonComponent,
    AppCardComponent,
    AppInputComponent,
    ImageUploadComponent,
    ReactiveFormsModule,
  ],
  templateUrl: './categoria-management.html',
  styleUrl: './categoria-management.scss',
})
export class CategoriaManagement {
  protected readonly imagePath = new FormControl('', { nonNullable: true });

  protected setCategoryImage(images: ImagenSubida[]): void {
    this.imagePath.setValue(images[0]?.url ?? '');
  }
}
