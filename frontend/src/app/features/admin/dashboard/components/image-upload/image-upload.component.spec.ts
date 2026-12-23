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
  const subirImagenes = vi.fn((_files: File[]) => of([uploadedImage]));

  beforeEach(async () => {
    subirImagenes.mockReset().mockImplementation((_files: File[]) => of([uploadedImage]));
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

  it('uploads unlimited selections in batches of five when no total limit is set', () => {
    const fixture = TestBed.createComponent(ImageUploadComponent);
    fixture.componentRef.setInput('maxFiles', null);
    fixture.detectChanges();
    subirImagenes.mockImplementation((files: File[]) =>
      of(
        files.map((file) => ({
          ...uploadedImage,
          name: file.name,
          url: `https://res.cloudinary.com/test/${file.name}`,
        })),
      ),
    );

    const files = Array.from(
      { length: 6 },
      (_, index) => new File(['image'], `foto-${index}.jpg`, { type: 'image/jpeg' }),
    );
    const input = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    let emittedCount = 0;
    fixture.componentInstance.imagesUploaded.subscribe((images) => {
      emittedCount += images.length;
    });
    Object.defineProperty(input, 'files', { configurable: true, value: files });
    input.dispatchEvent(new Event('change'));

    expect(subirImagenes).toHaveBeenNthCalledWith(1, files.slice(0, 5));
    expect(subirImagenes).toHaveBeenNthCalledWith(2, files.slice(5));
    expect(emittedCount).toBe(6);
  });
});
