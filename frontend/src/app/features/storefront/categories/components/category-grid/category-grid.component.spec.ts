import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import type { CategoriaPublica } from '../../modelos/categoria-publica.models';
import { CategoriasPublicasService } from '../../services/categorias-publicas.service';
import { CategoryGridComponent } from './category-grid.component';

describe('CategoryGridComponent', () => {
  let fixture: ComponentFixture<CategoryGridComponent>;
  const categoria: CategoriaPublica = {
    id: 1,
    categoria_padre_id: null,
    nombre: 'Agendas',
    slug: 'agendas',
    descripcion: 'Planeación para todos los días.',
    imagen: 'https://res.cloudinary.com/example/agendas.jpg',
    meta_title: null,
    meta_description: null,
    estado: 1,
    orden: 0,
  };
  const categoriasPublicas = {
    listarActivas: vi.fn(),
  };

  beforeEach(async () => {
    categoriasPublicas.listarActivas.mockReset().mockReturnValue(of([categoria]));

    await TestBed.configureTestingModule({
      imports: [CategoryGridComponent],
      providers: [
        provideRouter([]),
        { provide: CategoriasPublicasService, useValue: categoriasPublicas },
      ],
    }).compileComponents();
  });

  it('muestra la imagen, el nombre y la descripción de la categoría obtenida del servicio', () => {
    fixture = TestBed.createComponent(CategoryGridComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('img')?.getAttribute('src')).toBe(categoria.imagen);
    expect(element.querySelector('h3')?.textContent).toContain(categoria.nombre);
    expect(element.querySelector('.category-card__link')?.getAttribute('href')).toBe(
      `/categorias/${categoria.slug}`,
    );
    expect(element.querySelector('.category-card__description')?.textContent).toContain(
      categoria.descripcion,
    );
  });

  it('muestra una sola fila sin clonar tarjetas ni moverlas automáticamente', () => {
    const categorias = [categoria, { ...categoria, id: 2, nombre: 'Cuadernos', slug: 'cuadernos' }];
    categoriasPublicas.listarActivas.mockReturnValueOnce(of(categorias));
    fixture = TestBed.createComponent(CategoryGridComponent);
    fixture.detectChanges();

    const list = fixture.nativeElement.querySelector(
      '.category-grid__list--carousel',
    ) as HTMLUListElement;
    const elementos = Array.from(
      fixture.nativeElement.querySelectorAll('.category-card__link'),
    ) as HTMLAnchorElement[];

    expect(elementos).toHaveLength(2);
    expect(list.querySelectorAll('li[aria-hidden="true"]')).toHaveLength(0);
    expect(
      elementos.map((elemento) =>
        elemento.querySelector('.category-card__title')?.textContent?.trim(),
      ),
    ).toEqual(['Agendas', 'Cuadernos']);
    expect(
      fixture.nativeElement.querySelector('[aria-label="Mostrar categorías anteriores"]'),
    ).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('[aria-label="Mostrar categorías siguientes"]'),
    ).not.toBeNull();
  });

  it('desplaza las categorías al pulsar las flechas', () => {
    const categorias = [categoria, { ...categoria, id: 2, nombre: 'Cuadernos', slug: 'cuadernos' }];
    categoriasPublicas.listarActivas.mockReturnValueOnce(of(categorias));
    fixture = TestBed.createComponent(CategoryGridComponent);
    fixture.detectChanges();

    const viewport = fixture.nativeElement.querySelector(
      '.category-grid__viewport',
    ) as HTMLDivElement;
    const scrollBy = vi.fn();
    Object.defineProperty(viewport, 'clientWidth', { configurable: true, value: 800 });
    Object.defineProperty(viewport, 'scrollBy', { configurable: true, value: scrollBy });

    (
      fixture.nativeElement.querySelector(
        '[aria-label="Mostrar categorías siguientes"]',
      ) as HTMLButtonElement
    ).click();
    (
      fixture.nativeElement.querySelector(
        '[aria-label="Mostrar categorías anteriores"]',
      ) as HTMLButtonElement
    ).click();

    expect(scrollBy).toHaveBeenNthCalledWith(1, { left: 600 });
    expect(scrollBy).toHaveBeenNthCalledWith(2, { left: -600 });
  });

  it('muestra únicamente las subcategorías del padre sin repetir tarjetas', () => {
    const subcategorias = [
      {
        ...categoria,
        id: 2,
        categoria_padre_id: 1,
        nombre: 'Agendas escolares',
        slug: 'escolares',
      },
      { ...categoria, id: 3, categoria_padre_id: 1, nombre: 'Agendas de oficina', slug: 'oficina' },
      { ...categoria, id: 4, categoria_padre_id: null, nombre: 'Cuadernos', slug: 'cuadernos' },
    ];
    fixture = TestBed.createComponent(CategoryGridComponent);
    fixture.componentRef.setInput('parentId', 1);
    fixture.componentRef.setInput('carousel', false);
    fixture.componentRef.setInput('categoriasIniciales', subcategorias);
    fixture.detectChanges();

    const links = fixture.nativeElement.querySelectorAll('.category-card__link');

    expect(links).toHaveLength(2);
    expect(fixture.nativeElement.textContent).toContain('Agendas escolares');
    expect(fixture.nativeElement.textContent).toContain('Agendas de oficina');
    expect(fixture.nativeElement.textContent).not.toContain('Cuadernos');
    expect(fixture.nativeElement.querySelector('.category-grid__arrow')).toBeNull();
    expect(categoriasPublicas.listarActivas).not.toHaveBeenCalled();
  });

  it('muestra el estado vacío cuando no hay categorías activas', () => {
    categoriasPublicas.listarActivas.mockReturnValueOnce(of([]));
    fixture = TestBed.createComponent(CategoryGridComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Aún no hay categorías disponibles.');
  });

  it('muestra un espacio reservado cuando la categoría no tiene imagen', () => {
    categoriasPublicas.listarActivas.mockReturnValueOnce(
      of([{ ...categoria, descripcion: null, imagen: null }]),
    );
    fixture = TestBed.createComponent(CategoryGridComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('img')).toBeNull();
    expect(element.querySelector('.category-card__image--placeholder')).not.toBeNull();
    expect(element.querySelector('.category-card__description')).toBeNull();
  });

  it('muestra un error recuperable cuando falla la consulta', () => {
    categoriasPublicas.listarActivas.mockReturnValueOnce(
      throwError(() => new Error('No fue posible consultar las categorías.')),
    );
    fixture = TestBed.createComponent(CategoryGridComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No fue posible consultar las categorías.');
    expect(fixture.nativeElement.querySelector('app-button')).not.toBeNull();
  });
});
