import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import type { ImagenSubida } from '../../modelos/imagen.models';
import { ImagenService } from '../../services/imagen.service';
import { ImageUploadComponent } from './image-upload.component';

describe('ImageUploadComponent', () => {
  const uploadedImage: ImagenSubida = {
    name: 'foto.jpg',
    url: '/api/v1/media/images/0123456789abcdef0123456789abcdef.jpg',
    mime_type: 'image/jpeg',
    size_bytes: 1024,
    width: 1200,
    height: 800,
  };
  const subirImagenes = vi.fn(() => of([uploadedImage]));

  beforeEach(async () => {
    subirImagenes.mockClear();
    await TestBed.configureTestingModule({
      imports: [ImageUploadComponent],
      providers: [
        {
          provide: ImagenService,
          useValue: { subirImagenes },
        },
      ],
    }).compileComponents();
  });

  it('sends an allowed image and emits its stored URL', () => {
    const fixture = TestBed.createComponent(ImageUploadComponent);
    fixture.detectChanges();
    let emittedImages: ImagenSubida[] = [];
    fixture.componentInstance.imagesUploaded.subscribe((images) => {
      emittedImages = images;
    });

    const input = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['image'], 'foto.jpg', { type: 'image/jpeg' });
    Object.defineProperty(input, 'files', { configurable: true, value: [file] });
    input.dispatchEvent(new Event('change'));

    expect(subirImagenes).toHaveBeenCalledWith([file]);
    expect(emittedImages).toEqual([uploadedImage]);
  });

  it('rejects images larger than the per-file limit before sending the request', () => {
    const fixture = TestBed.createComponent(ImageUploadComponent);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'pesada.jpg', {
      type: 'image/jpeg',
    });
    Object.defineProperty(input, 'files', { configurable: true, value: [file] });
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(subirImagenes).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain(
      'Cada imagen debe pesar como máximo 10 MiB',
    );
  });
});
