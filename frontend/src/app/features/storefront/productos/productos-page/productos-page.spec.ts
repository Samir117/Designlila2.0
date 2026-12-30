import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, type ParamMap } from '@angular/router';
import { Subject, of } from 'rxjs';

import { ProductosPage } from './productos-page';
import { CatalogoProductosService } from '../servicios/catalogo-productos.service';
import type { ProductoDetallePublico } from '../modelos/productos.models';

describe('ProductosPage', () => {
  let component: ProductosPage;
  let fixture: ComponentFixture<ProductosPage>;
  let producto: ProductoDetallePublico;
  let parametrosRuta: Subject<ParamMap>;

  beforeEach(async () => {
    producto = crearProducto('Agendas');
    parametrosRuta = new Subject<ParamMap>();

    await TestBed.configureTestingModule({
      imports: [ProductosPage],
      providers: [
        { provide: ActivatedRoute, useValue: { paramMap: parametrosRuta.asObservable() } },
        {
          provide: CatalogoProductosService,
          useValue: { obtenerPorSlug: () => of(producto) },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductosPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
    parametrosRuta.next(convertToParamMap({ slug: 'producto' }));
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra el skeleton del detalle mientras carga el producto', () => {
    const loadingFixture = TestBed.createComponent(ProductosPage);
    loadingFixture.detectChanges();

    const element = loadingFixture.nativeElement as HTMLElement;

    expect(element.querySelector('.producto-detalle-skeleton[aria-busy="true"]')).not.toBeNull();
    expect(element.querySelector('.producto-detalle-skeleton p')).toBeNull();
  });

  it('muestra las unidades que quedan y las actualiza al cambiar la cantidad', () => {
    expect(fixture.nativeElement.textContent).toContain('Imagenes de referencia');

    const existencia = fixture.nativeElement.querySelector('.stock-restante') as HTMLElement;
    expect(existencia.textContent).toContain('5');

    const aumentar = fixture.nativeElement.querySelector(
      '[aria-label="Aumentar cantidad"]',
    ) as HTMLButtonElement;
    aumentar.click();
    fixture.detectChanges();

    expect(existencia.textContent).toContain('4');
  });

  it('permite recorrer las imágenes con flechas y vuelve al inicio al llegar al final', () => {
    producto.images = [
      { id: 1, ruta: '/foto-1.jpg', texto_alternativo: null, es_principal: 1, orden: 0 },
      { id: 2, ruta: '/foto-2.jpg', texto_alternativo: null, es_principal: 0, orden: 1 },
      { id: 3, ruta: '/foto-3.jpg', texto_alternativo: null, es_principal: 0, orden: 2 },
    ];
    parametrosRuta.next(convertToParamMap({ slug: 'producto-con-galeria' }));
    fixture.detectChanges();

    const imagen = fixture.nativeElement.querySelector(
      '.producto-galeria__principal',
    ) as HTMLImageElement;
    expect(fixture.nativeElement.querySelector('.producto-imagen-skeleton')).not.toBeNull();

    imagen.dispatchEvent(new Event('load'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.producto-imagen-skeleton')).toBeNull();

    const next = fixture.nativeElement.querySelector(
      '[aria-label="Ver imagen siguiente"]',
    ) as HTMLButtonElement;
    const previous = fixture.nativeElement.querySelector(
      '[aria-label="Ver imagen anterior"]',
    ) as HTMLButtonElement;

    expect(imagen.getAttribute('src')).toBe('/foto-1.jpg');
    expect(fixture.nativeElement.querySelector('.miniaturas')).toBeNull();

    next.click();
    fixture.detectChanges();
    expect(imagen.getAttribute('src')).toBe('/foto-2.jpg');
    expect(fixture.nativeElement.querySelector('.producto-imagen-skeleton')).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('.producto-galeria__contador')?.textContent,
    ).toContain('2 / 3');

    next.click();
    next.click();
    fixture.detectChanges();
    expect(imagen.getAttribute('src')).toBe('/foto-1.jpg');

    previous.click();
    fixture.detectChanges();
    expect(imagen.getAttribute('src')).toBe('/foto-3.jpg');
  });

  it('actualiza el precio al alcanzar el mínimo de unidades', () => {
    producto.descuento_cantidad = { porcentaje: '10.00', cantidad_minima: 3 };
    parametrosRuta.next(convertToParamMap({ slug: 'producto-con-descuento' }));
    fixture.detectChanges();

    const aumentar = fixture.nativeElement.querySelector(
      '[aria-label="Aumentar cantidad"]',
    ) as HTMLButtonElement;
    aumentar.click();
    aumentar.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.precio span')?.textContent).toContain('9.000');
    expect(fixture.nativeElement.querySelector('.precio del')?.textContent).toContain('10.000');
    expect(fixture.nativeElement.textContent).toContain('Ahorras');
  });

  it('actualiza el precio mostrado al alcanzar el tramo por cantidad', () => {
    producto.precio_por_cantidad = [
      { cantidad_desde: 1, cantidad_hasta: 2, precio_unitario: '10000.00' },
      { cantidad_desde: 3, cantidad_hasta: null, precio_unitario: '8000.00' },
    ];
    parametrosRuta.next(convertToParamMap({ slug: 'producto-con-precios-por-cantidad' }));
    fixture.detectChanges();

    const aumentar = fixture.nativeElement.querySelector(
      '[aria-label="Aumentar cantidad"]',
    ) as HTMLButtonElement;
    aumentar.click();
    aumentar.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.precio span')?.textContent).toContain('8.000');
    expect(fixture.nativeElement.textContent).toContain('3 o más unidades');
    expect(fixture.nativeElement.textContent).toContain('8.000 c/u');
  });

  it('incluye Product con precio y disponibilidad en JSON-LD', () => {
    const schemaScript = document.getElementById('page-structured-data');
    const schema = JSON.parse(schemaScript?.textContent ?? '{}');
    const canonical = document.querySelector('link[rel="canonical"]');

    expect(schema['@type']).toBe('Product');
    expect(schema.name).toBe('Producto de prueba');
    expect(schema.offers.priceCurrency).toBe('COP');
    expect(schema.offers.price).toBe('10000.00');
    expect(schema.offers.availability).toBe('https://schema.org/InStock');
    expect(canonical?.getAttribute('href')).toBe('https://www.designlila.com/productos/producto/');
  });

  it('oculta la nota de imagen en la categoría Insumos y materiales', () => {
    producto = crearProducto('Insumos y materiales');
    parametrosRuta.next(convertToParamMap({ slug: 'otro-producto' }));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Imagenes de referencia');
  });

  it('muestra solo los valores de atributos en las opciones de variante', () => {
    producto = crearProducto('Agendas');
    producto.modo_inventario = 'variantes';
    producto.variants = [
      {
        id: 21,
        sku: 'AGENDA-M-LILA',
        nombre: 'Talla M',
        atributos: { talla: 'M', color: 'Lila' },
        precio: '22000.00',
        stock: 3,
        in_stock: 1,
      },
    ];
    parametrosRuta.next(convertToParamMap({ slug: 'producto-con-variantes' }));
    fixture.detectChanges();

    const sizeSelect = fixture.nativeElement.querySelector('#product-attr-0') as HTMLSelectElement;
    const sizeOption = fixture.nativeElement.querySelector(
      '#product-attr-0 option[value="M"]',
    ) as HTMLOptionElement;

    expect(sizeOption.textContent?.trim()).toBe('M');
    sizeSelect.value = 'M';
    sizeSelect.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    const colorOption = fixture.nativeElement.querySelector(
      '#product-attr-1 option[value="Lila"]',
    ) as HTMLOptionElement;

    expect(colorOption.textContent?.trim()).toBe('Lila');
  });
});

function crearProducto(categoria: string): ProductoDetallePublico {
  return {
    id: 1,
    categoria_id: 1,
    categoria,
    sku: 'SKU-1',
    nombre: 'Producto de prueba',
    slug: 'producto',
    descripcion: null,
    descripcion_corta: null,
    precio: '10000.00',
    precio_oferta: null,
    descuento_cantidad: null,
    controlar_stock: 1,
    peso: null,
    meta_title: null,
    meta_description: null,
    destacado: 0,
    modo_inventario: 'simple',
    tipo_entrega: 'fisico',
    created_at: '2026-01-01',
    stock: 6,
    in_stock: 1,
    images: [],
    variants: [],
  };
}
