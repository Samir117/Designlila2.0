import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { ProductosPublicosService } from '../../../products/services/productos-publicos.service';
import type { CategoriaPublica } from '../../modelos/categoria-publica.models';
import { CategoriasPublicasService } from '../../services/categorias-publicas.service';
import { CategoryPage } from './category-page.page';

describe('CategoryPage', () => {
  let fixture: ComponentFixture<CategoryPage>;
  const categoria: CategoriaPublica = {
    id: 1,
    categoria_padre_id: null,
    nombre: 'Agendas',
    slug: 'agendas',
    descripcion: 'Planeación para todos los días.',
    imagen: 'https://example.com/agendas.jpg',
    meta_title: null,
    meta_description: null,
    estado: 1,
    orden: 0,
  };
  let paramMap: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  const categoriasPublicas = {
    listarActivas: vi.fn(),
  };
  const productosPublicos = {
    listarCatalogo: vi.fn(),
  };
  const mensajeError = {
    obtener: vi.fn(),
  };

  beforeEach(async () => {
    paramMap = new BehaviorSubject(convertToParamMap({ slug: categoria.slug }));
    categoriasPublicas.listarActivas.mockReset().mockReturnValue(of([categoria]));
    productosPublicos.listarCatalogo
      .mockReset()
      .mockReturnValue(of({ items: [], pagination: { page: 1, per_page: 6, total: 0 } }));
    mensajeError.obtener.mockReset().mockReturnValue('No se pudo cargar esta categoría.');

    await TestBed.configureTestingModule({
      imports: [CategoryPage],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap,
            snapshot: { paramMap: convertToParamMap({ slug: categoria.slug }) },
          },
        },
        { provide: CategoriasPublicasService, useValue: categoriasPublicas },
        { provide: ProductosPublicosService, useValue: productosPublicos },
        { provide: MensajeErrorService, useValue: mensajeError },
      ],
    }).compileComponents();
  });

  it('muestra la categoría y solicita el catálogo filtrado por su slug', () => {
    fixture = TestBed.createComponent(CategoryPage);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('h1')?.textContent).toContain(categoria.nombre);
    expect(element.querySelector('.category-page__image')?.getAttribute('src')).toBe(
      categoria.imagen,
    );
    expect(productosPublicos.listarCatalogo).toHaveBeenCalledWith({
      page: 1,
      perPage: 8,
      sort: 'newest',
      category: categoria.slug,
    });
  });

  it('muestra subcategorías antes del catálogo sin cambiar productos existentes', () => {
    const subcategoria: CategoriaPublica = {
      ...categoria,
      id: 2,
      categoria_padre_id: categoria.id,
      nombre: 'Agendas escolares',
      slug: 'agendas-escolares',
    };
    categoriasPublicas.listarActivas.mockReturnValueOnce(of([categoria, subcategoria]));
    fixture = TestBed.createComponent(CategoryPage);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const subcategoryLink = element.querySelector(
      '.category-page__subcategories .category-card__link',
    ) as HTMLAnchorElement;

    expect(subcategoryLink.textContent).toContain('Agendas escolares');
    expect(subcategoryLink.getAttribute('href')).toBe('/categorias/agendas-escolares');
    expect(productosPublicos.listarCatalogo).toHaveBeenCalledWith({
      page: 1,
      perPage: 8,
      sort: 'newest',
      category: categoria.slug,
    });
    expect(categoriasPublicas.listarActivas).toHaveBeenCalledTimes(1);
  });

  it('muestra los productos de la subcategoría y permite volver a la principal', () => {
    const subcategoria: CategoriaPublica = {
      ...categoria,
      id: 2,
      categoria_padre_id: categoria.id,
      nombre: 'Agendas escolares',
      slug: 'agendas-escolares',
    };
    categoriasPublicas.listarActivas.mockReturnValueOnce(of([categoria, subcategoria]));
    paramMap.next(convertToParamMap({ slug: subcategoria.slug }));
    fixture = TestBed.createComponent(CategoryPage);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const backLink = element.querySelector('.category-page__back') as HTMLAnchorElement;

    expect(element.querySelector('h1')?.textContent).toContain(subcategoria.nombre);
    expect(backLink.getAttribute('href')).toBe('/categorias/agendas');
    expect(element.querySelector('.category-page__subcategories')).toBeNull();
    expect(productosPublicos.listarCatalogo).toHaveBeenCalledWith({
      page: 1,
      perPage: 8,
      sort: 'newest',
      category: subcategoria.slug,
    });
  });

  it('indica cuando la categoría solicitada no existe y permite volver a explorar', () => {
    categoriasPublicas.listarActivas.mockReturnValueOnce(of([]));
    fixture = TestBed.createComponent(CategoryPage);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const link = element.querySelector('.category-page__not-found a') as HTMLAnchorElement;

    expect(element.textContent).toContain('No encontramos esta categoría');
    expect(link.getAttribute('href')).toBe('/#categorias');
    expect(productosPublicos.listarCatalogo).not.toHaveBeenCalled();
  });
});
