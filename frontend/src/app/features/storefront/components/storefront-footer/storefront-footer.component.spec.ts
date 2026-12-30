import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { StorefrontFooterComponent } from './storefront-footer.component';

describe('StorefrontFooterComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StorefrontFooterComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('renders the storefront links and contact information', () => {
    const fixture = TestBed.createComponent(StorefrontFooterComponent);
    fixture.detectChanges();

    const footer = fixture.nativeElement as HTMLElement;

    expect(footer.querySelector('footer')).not.toBeNull();
    expect(footer.textContent).toContain('Enlaces rápidos');
    expect(footer.textContent).toContain('Productos');
    expect(footer.querySelector('a[href="mailto:contacto@designlila.com"]')).not.toBeNull();
    expect(footer.textContent).toContain('Todos los derechos reservados.');
  });
});
