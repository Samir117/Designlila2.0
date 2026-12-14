import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { MensajeErrorService } from '../../../../core/api/mensaje-error.service';
import type {
  ProductoCatalogoPublico,
  ProductosPublicosPaginados,
} from '../modelos/producto-publico.models';
import { ProductosPublicosService } from '../services/productos-publicos.service';
import { StorePage } from './store-page.page';

describe('StorePage', () => {
  let fixture: ComponentFixture<StorePage>;
  const producto: ProductoCatalogoPublico = {
    id: 8,
    sku: 'AGENDA-08',
    nombre: 'Agenda de flores',
    slug: 'agenda-de-flores',
    descripcion: null,
    descripcion_corta: null,
    precio: '50000.00',
    precio_oferta: null,
    destacado: 0,
    imagen: 'https://example.com/agenda.jpg',
    categoria: 'Agendas',
    tipo_entrega: 'fisico',
    in_stock: 1,
  };
  const respuesta: ProductosPublicosPaginados<ProductoCatalogoPublico> = {
    items: [producto],
    pagination: { page: 1, per_page: 6, total: 1 },
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StorePage],
      providers: [
        provideRouter([]),
        {
          provide: ProductosPublicosService,
          useValue: { listarCatalogo: vi.fn().mockReturnValue(of(respuesta)) },
        },
        {
          provide: MensajeErrorService,
          useValue: { obtener: vi.fn().mockReturnValue('No se pudieron cargar los productos.') },
        },
      ],
    }).compileComponents();
  });

  it('navega a la ruta del producto seleccionado', () => {
    fixture = TestBed.createComponent(StorePage);
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector(
      '.product-card__action button',
    ) as HTMLButtonElement;
    button.click();

    expect(navigate).toHaveBeenCalledWith(['/productos', producto.slug]);
  });

  it('prepara el enlace a la futura página de envíos', () => {
    fixture = TestBed.createComponent(StorePage);
    fixture.detectChanges();

    const link = fixture.nativeElement.querySelector('.paso3__description a') as HTMLAnchorElement;

    expect(link.textContent?.trim()).toBe('Consulta aquí el envío físico');
    expect(link.getAttribute('href')).toBe('/envios');
  });

  it('centra el encabezado principal de la tienda', () => {
    fixture = TestBed.createComponent(StorePage);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.store-header .page-header--centered'),
    ).not.toBeNull();
  });
});
