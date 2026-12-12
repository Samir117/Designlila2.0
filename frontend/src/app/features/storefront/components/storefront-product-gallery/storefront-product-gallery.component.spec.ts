import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { MensajeErrorService } from '../../../../core/api/mensaje-error.service';
import type { ProductoPublico } from '../../products/modelos/producto-publico.models';
import { ProductosPublicosService } from '../../products/services/productos-publicos.service';
import { StorefrontProductGalleryComponent } from './storefront-product-gallery.component';

describe('StorefrontProductGalleryComponent', () => {
  let fixture: ComponentFixture<StorefrontProductGalleryComponent>;
  const producto: ProductoPublico = {
    id: 1,
    sku: 'AGENDA-01',
    nombre: 'Agenda personalizada',
    slug: 'agenda-personalizada',
    descripcion: null,
    descripcion_corta: null,
    precio: '45000.00',
    precio_oferta: null,
    destacado: 0,
    imagen: 'https://example.com/agenda.jpg',
  };
  const productosPublicos = {
    listarParaGaleria: vi.fn(),
  };
  const mensajeError = {
    obtener: vi.fn(),
  };

  beforeEach(async () => {
    productosPublicos.listarParaGaleria.mockReset().mockReturnValue(of([producto]));
    mensajeError.obtener.mockReset().mockReturnValue('No se pudieron cargar las imágenes.');

    await TestBed.configureTestingModule({
      imports: [StorefrontProductGalleryComponent],
      providers: [
        provideRouter([]),
        { provide: ProductosPublicosService, useValue: productosPublicos },
        { provide: MensajeErrorService, useValue: mensajeError },
      ],
    }).compileComponents();
  });

  it('muestra las imágenes con texto alternativo tomado del producto', () => {
    fixture = TestBed.createComponent(StorefrontProductGalleryComponent);
    fixture.detectChanges();

    const image = fixture.nativeElement.querySelector('img') as HTMLImageElement;

    expect(image.getAttribute('src')).toBe(producto.imagen);
    expect(image.getAttribute('alt')).toBe('');
    expect(image.closest('a')?.getAttribute('href')).toBe(
      `/productos/${producto.slug}`,
    );
    expect(image.closest('a')?.getAttribute('aria-label')).toBe(
      `Ver producto ${producto.nombre}`,
    );
    expect(fixture.nativeElement.querySelectorAll('.storefront-product-gallery__item')).toHaveLength(1);
  });

  it('muestra un estado vacío cuando no hay imágenes de productos', () => {
    productosPublicos.listarParaGaleria.mockReturnValueOnce(of([]));
    fixture = TestBed.createComponent(StorefrontProductGalleryComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Aún no hay imágenes de productos disponibles.',
    );
  });

  it('permite reintentar si falla la consulta', () => {
    productosPublicos.listarParaGaleria.mockReturnValueOnce(
      throwError(() => new Error('Error de prueba')),
    );
    fixture = TestBed.createComponent(StorefrontProductGalleryComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No se pudieron cargar las imágenes.');
    expect(fixture.nativeElement.querySelector('app-button')).not.toBeNull();
  });
});
