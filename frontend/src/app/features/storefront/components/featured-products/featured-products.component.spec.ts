import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { MensajeErrorService } from '../../../../core/api/mensaje-error.service';
import type { ProductoPublico } from '../../products/modelos/producto-publico.models';
import { ProductosPublicosService } from '../../products/services/productos-publicos.service';
import { FeaturedProductsComponent } from './featured-products.component';

describe('FeaturedProductsComponent', () => {
  let fixture: ComponentFixture<FeaturedProductsComponent>;
  const producto: ProductoPublico = {
    id: 1,
    sku: 'AGENDA-01',
    nombre: 'Agenda personalizada',
    slug: 'agenda-personalizada',
    descripcion: null,
    descripcion_corta: 'Una agenda hecha a tu medida.',
    precio: '45000.00',
    precio_oferta: null,
    destacado: 1,
    imagen: 'https://example.com/agenda.jpg',
  };
  const productosPublicos = {
    listarDestacados: vi.fn(),
  };
  const mensajeError = {
    obtener: vi.fn(),
  };

  beforeEach(async () => {
    productosPublicos.listarDestacados.mockReset().mockReturnValue(of([producto]));
    mensajeError.obtener.mockReset().mockReturnValue('No se pudieron cargar los productos.');

    await TestBed.configureTestingModule({
      imports: [FeaturedProductsComponent],
      providers: [
        { provide: ProductosPublicosService, useValue: productosPublicos },
        { provide: MensajeErrorService, useValue: mensajeError },
      ],
    }).compileComponents();
  });

  it('muestra la imagen, nombre y descripción de productos destacados', () => {
    fixture = TestBed.createComponent(FeaturedProductsComponent);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('.featured-products__header')).toBeNull();
    expect(element.querySelector('img')?.getAttribute('src')).toBe(producto.imagen);
    expect(element.querySelector('h3')?.textContent?.trim()).toBe(producto.nombre);
    expect(element.querySelector('.featured-product > p')?.textContent?.trim()).toBe(
      producto.descripcion_corta,
    );
    expect(element.textContent).toContain('Ver producto');
  });

  it('emite el producto seleccionado para que la página consumidora gestione la navegación', () => {
    fixture = TestBed.createComponent(FeaturedProductsComponent);
    const selected = vi.fn();
    fixture.componentInstance.productSelected.subscribe(selected);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector(
      '.featured-product__action button',
    ) as HTMLButtonElement;
    button.click();

    expect(selected).toHaveBeenCalledWith(producto);
  });

  it('muestra un estado vacío cuando no hay productos destacados', () => {
    productosPublicos.listarDestacados.mockReturnValueOnce(of([]));
    fixture = TestBed.createComponent(FeaturedProductsComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Aún no hay productos destacados disponibles.',
    );
  });

  it('muestra un error recuperable si falla la consulta', () => {
    productosPublicos.listarDestacados.mockReturnValueOnce(
      throwError(() => new Error('Error de prueba')),
    );
    fixture = TestBed.createComponent(FeaturedProductsComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'No se pudieron cargar los productos.',
    );
    expect(fixture.nativeElement.querySelector('app-button')).not.toBeNull();
  });
});
