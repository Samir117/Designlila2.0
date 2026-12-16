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

  it('abre y cierra el menú móvil con el botón hamburguesa', () => {
    fixture = TestBed.createComponent(StorefrontNavbarComponent);
    fixture.detectChanges();

    const menuToggle = fixture.nativeElement.querySelector('.navbar-toggle') as HTMLButtonElement;
    const menu = fixture.nativeElement.querySelector('#storefront-menu') as HTMLElement;

    expect(menuToggle.getAttribute('aria-expanded')).toBe('false');
    expect(menu.classList.contains('navbar-menu--open')).toBe(false);

    menuToggle.click();
    fixture.detectChanges();

    expect(menuToggle.getAttribute('aria-expanded')).toBe('true');
    expect(menu.classList.contains('navbar-menu--open')).toBe(true);

    menuToggle.click();
    fixture.detectChanges();

    expect(menuToggle.getAttribute('aria-expanded')).toBe('false');
    expect(menu.classList.contains('navbar-menu--open')).toBe(false);
  });

  it('cierra el menú con Escape y devuelve el foco al botón', () => {
    fixture = TestBed.createComponent(StorefrontNavbarComponent);
    fixture.detectChanges();

    const menuToggle = fixture.nativeElement.querySelector('.navbar-toggle') as HTMLButtonElement;
    menuToggle.click();
    fixture.detectChanges();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(menuToggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(menuToggle);
  });

  it('cierra los resultados al hacer clic fuera y conserva el término de búsqueda', async () => {
    fixture = TestBed.createComponent(StorefrontNavbarComponent);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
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
