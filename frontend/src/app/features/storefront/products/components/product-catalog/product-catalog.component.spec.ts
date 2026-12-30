import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import type {
  ProductoCatalogoPublico,
  ProductosPublicosPaginados,
} from '../../modelos/producto-publico.models';
import { ProductosPublicosService } from '../../services/productos-publicos.service';
import { ProductCatalogComponent } from './product-catalog.component';

describe('ProductCatalogComponent', () => {
  let fixture: ComponentFixture<ProductCatalogComponent>;
  const producto: ProductoCatalogoPublico = {
    id: 8,
    sku: 'AGENDA-08',
    nombre: 'Agenda de flores',
    slug: 'agenda-de-flores',
    descripcion: null,
    descripcion_corta: null,
    precio: '50000.00',
    precio_oferta: '42000.00',
    destacado: 0,
    imagen: 'https://example.com/agenda.jpg',
    categoria: 'Agendas',
    tipo_entrega: 'digital',
    in_stock: 1,
  };
  const productoSiguiente: ProductoCatalogoPublico = {
    ...producto,
    id: 9,
    sku: 'AGENDA-09',
    nombre: 'Agenda de hojas',
    slug: 'agenda-de-hojas',
  };
  const respuesta: ProductosPublicosPaginados<ProductoCatalogoPublico> = {
    items: [producto],
    pagination: { page: 1, per_page: 8, total: 7 },
  };
  const productosPublicos = {
    listarCatalogo: vi.fn(),
  };
  const mensajeError = {
    obtener: vi.fn(),
  };

  beforeEach(async () => {
    productosPublicos.listarCatalogo.mockReset().mockReturnValue(of(respuesta));
    mensajeError.obtener.mockReset().mockReturnValue('No se pudieron cargar los productos.');

    await TestBed.configureTestingModule({
      imports: [ProductCatalogComponent],
      providers: [
        { provide: ProductosPublicosService, useValue: productosPublicos },
        { provide: MensajeErrorService, useValue: mensajeError },
      ],
    }).compileComponents();
  });

  it('carga ocho productos por página y presenta los datos del catálogo', () => {
    fixture = TestBed.createComponent(ProductCatalogComponent);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;

    expect(productosPublicos.listarCatalogo).toHaveBeenCalledWith({
      page: 1,
      perPage: 8,
      sort: 'newest',
    });
    expect(element.textContent).toContain('7 productos');
    expect(element.textContent).toContain('Descargable');
    expect(element.textContent).toContain('Disponible');
    expect(element.textContent).toContain('Oferta');
    expect(element.querySelector('del')?.textContent?.replace(/\s/g, '')).toContain('$50.000');
    expect(element.querySelectorAll('.product-catalog__grid')).toHaveLength(1);
    expect(element.querySelector('.product-catalog__load-more button')?.textContent).toContain(
      'Ver más',
    );
  });

  it('muestra tarjetas skeleton sin un mensaje visible mientras carga el catálogo', () => {
    productosPublicos.listarCatalogo.mockReturnValueOnce(
      new Subject<ProductosPublicosPaginados<ProductoCatalogoPublico>>(),
    );
    fixture = TestBed.createComponent(ProductCatalogComponent);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelectorAll('.product-catalog__item--skeleton')).toHaveLength(8);
    expect(element.querySelector('.product-catalog__summary app-skeleton')).not.toBeNull();
    expect(element.querySelector('.product-catalog__summary p')).toBeNull();
    expect(element.querySelector('.product-catalog__grid[aria-busy="true"]')).not.toBeNull();
  });

  it('abre el producto al presionar su imagen', () => {
    fixture = TestBed.createComponent(ProductCatalogComponent);
    const selected = vi.fn();
    fixture.componentInstance.productSelected.subscribe(selected);
    fixture.detectChanges();

    const imageButton = fixture.nativeElement.querySelector(
      '.product-card__image-trigger',
    ) as HTMLButtonElement;
    imageButton.click();

    expect(selected).toHaveBeenCalledWith(producto);
  });

  it('carga más solo al hacer clic y reinicia el listado al cambiar el orden', () => {
    fixture = TestBed.createComponent(ProductCatalogComponent);
    const selected = vi.fn();
    fixture.componentInstance.productSelected.subscribe(selected);
    productosPublicos.listarCatalogo
      .mockReturnValueOnce(of(respuesta))
      .mockReturnValueOnce(
        of({
          items: [productoSiguiente],
          pagination: { page: 2, per_page: 8, total: 7 },
        }),
      )
      .mockReturnValue(of(respuesta));
    fixture.detectChanges();

    expect(productosPublicos.listarCatalogo).toHaveBeenCalledTimes(1);

    const moreButton = fixture.nativeElement.querySelector(
      '.product-catalog__load-more button',
    ) as HTMLButtonElement;
    moreButton.click();
    fixture.detectChanges();

    expect(productosPublicos.listarCatalogo).toHaveBeenLastCalledWith({
      page: 2,
      perPage: 8,
      sort: 'newest',
    });
    expect(fixture.nativeElement.querySelectorAll('.product-card')).toHaveLength(2);

    const sort = fixture.nativeElement.querySelector('select') as HTMLSelectElement;
    sort.value = 'price_asc';
    sort.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(productosPublicos.listarCatalogo).toHaveBeenLastCalledWith({
      page: 1,
      perPage: 8,
      sort: 'price_asc',
    });
    expect(fixture.nativeElement.querySelectorAll('.product-card')).toHaveLength(1);

    const button = fixture.nativeElement.querySelector(
      '.product-card__action button',
    ) as HTMLButtonElement;
    button.click();

    expect(selected).toHaveBeenCalledWith(producto);
  });

  it('oculta "Ver más" cuando ya se muestran todos los productos', () => {
    productosPublicos.listarCatalogo.mockReturnValueOnce(
      of({
        ...respuesta,
        pagination: { page: 1, per_page: 8, total: 1 },
      }),
    );
    fixture = TestBed.createComponent(ProductCatalogComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.product-catalog__load-more')).toBeNull();
  });

  it('filtra los productos por categoría y muestra su nombre', () => {
    fixture = TestBed.createComponent(ProductCatalogComponent);
    fixture.componentRef.setInput('categorySlug', 'agendas');
    fixture.componentRef.setInput('categoryName', 'Agendas');
    fixture.detectChanges();

    expect(productosPublicos.listarCatalogo).toHaveBeenCalledWith({
      page: 1,
      perPage: 8,
      sort: 'newest',
      category: 'agendas',
    });
    expect(fixture.nativeElement.textContent).toContain('Productos de Agendas');
  });
});
