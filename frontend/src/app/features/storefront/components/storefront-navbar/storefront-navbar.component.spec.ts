import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ProductosPublicosService } from '../../products/services/productos-publicos.service';
import { StorefrontNavbarComponent } from './storefront-navbar.component';

describe('StorefrontNavbarComponent', () => {
  let fixture: ComponentFixture<StorefrontNavbarComponent>;
  const productosPublicos = {
    buscarProductos: vi.fn(),
  };

  beforeEach(async () => {
    productosPublicos.buscarProductos.mockReset().mockReturnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [StorefrontNavbarComponent],
      providers: [
        provideRouter([]),
        { provide: ProductosPublicosService, useValue: productosPublicos },
      ],
    }).compileComponents();
  });

  it('enlaza el elemento Categorías con la página de todas las categorías', () => {
    fixture = TestBed.createComponent(StorefrontNavbarComponent);
    fixture.detectChanges();

    const categoryLink = fixture.nativeElement.querySelector(
      '.nav-links a[routerLink="/categorias"]',
    ) as HTMLAnchorElement;

    expect(categoryLink.getAttribute('href')).toBe('/categorias');
  });

  it('cierra los resultados al hacer clic fuera y conserva el término de búsqueda', async () => {
    fixture = TestBed.createComponent(StorefrontNavbarComponent);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector(
      'input[type="search"]',
    ) as HTMLInputElement;
    input.value = 'agenda';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise<void>((resolve) => setTimeout(resolve, 300));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.navbar-search__results')).not.toBeNull();

    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.navbar-search__results')).toBeNull();
    expect(input.value).toBe('agenda');
  });
});
