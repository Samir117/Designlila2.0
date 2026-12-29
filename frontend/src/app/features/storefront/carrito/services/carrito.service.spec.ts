import { beforeEach, describe, expect, it } from 'vitest';
import { CarritoService } from './carrito.service';
import type {
  ProductoParaAgregarCarrito,
  VarianteParaAgregarCarrito,
} from '../modelos/carrito.models';

describe('CarritoService quantity discounts', () => {
  let carrito: CarritoService;

  beforeEach(() => {
    localStorage.clear();
    carrito = new CarritoService();
  });

  it('applies the discount to every unit when a variant reaches its threshold', () => {
    const producto = crearProducto();
    const variante = crearVariante(11);

    carrito.agregar(producto, 2, variante);
    carrito.agregar(producto, 1, variante);

    expect(carrito.lineas()[0]).toMatchObject({
      cantidad: 3,
      precioUnitarioFinal: '900.00',
      descuentoPorcentaje: '10.00',
      ahorroTotal: '300.00',
      subtotal: '2700.00',
    });
    expect(carrito.subtotal()).toBe('3000.00');
    expect(carrito.descuentoCantidadTotal()).toBe('300.00');
    expect(carrito.total()).toBe('2700.00');
  });

  it('counts units for each variant separately', () => {
    const producto = crearProducto();
    const tallaM = crearVariante(11);
    const tallaL = crearVariante(12);

    carrito.agregar(producto, 2, tallaM);
    carrito.agregar(producto, 2, tallaL);

    expect(carrito.lineas().map((linea) => linea.descuentoPorcentaje)).toEqual([null, null]);

    carrito.agregar(producto, 1, tallaM);

    expect(carrito.lineas().map((linea) => linea.descuentoPorcentaje)).toEqual(['10.00', null]);
    expect(carrito.descuentoCantidadTotal()).toBe('300.00');
  });

  it('applies a tier price to all units and evaluates each variant independently', () => {
    const producto = crearProducto();
    producto.descuento_cantidad = null;
    producto.precio_por_cantidad = [
      { cantidad_desde: 1, cantidad_hasta: 2, precio_unitario: '1000.00' },
      { cantidad_desde: 3, cantidad_hasta: null, precio_unitario: '750.00' },
    ];
    const tallaM = crearVariante(11);
    const tallaL = crearVariante(12);

    carrito.agregar(producto, 2, tallaM);
    carrito.agregar(producto, 2, tallaL);

    expect(carrito.lineas().map((linea) => linea.precioUnitarioFinal)).toEqual([
      '1000.00',
      '1000.00',
    ]);

    carrito.agregar(producto, 1, tallaM);

    expect(carrito.lineas()).toMatchObject([
      {
        cantidad: 3,
        precioUnitarioFinal: '750.00',
        precioPorCantidadAplicado: true,
        ahorroTotal: '0.00',
        subtotal: '2250.00',
      },
      {
        cantidad: 2,
        precioUnitarioFinal: '1000.00',
        precioPorCantidadAplicado: true,
        subtotal: '2000.00',
      },
    ]);
    expect(carrito.total()).toBe('4250.00');
  });

  it('caps catalog quantities at 999 units', () => {
    const producto = crearProducto();
    producto.modo_inventario = 'simple';

    expect(carrito.agregar(producto, 1000, null)).toBe(true);
    expect(carrito.items()[0].cantidad).toBe(999);
    expect(carrito.cambiarCantidad(producto.id, null, 1000)).toBe(false);
  });

  it('stacks the quantity discount on the current sale price', () => {
    const producto = crearProducto();
    producto.modo_inventario = 'simple';
    producto.precio = '1200.00';
    producto.precio_oferta = '1000.00';

    carrito.agregar(producto, 3, null);

    expect(carrito.lineas()[0]).toMatchObject({
      precioUnitario: '1000.00',
      precioUnitarioFinal: '900.00',
      ahorroTotal: '300.00',
    });
  });
});

function crearProducto(): ProductoParaAgregarCarrito {
  return {
    id: 5,
    sku: 'PROD-5',
    nombre: 'Producto de prueba',
    slug: 'producto-prueba',
    precio: '1000.00',
    precio_oferta: null,
    descuento_cantidad: { porcentaje: '10.00', cantidad_minima: 3 },
    tipo_entrega: 'fisico',
    modo_inventario: 'variantes',
    stock: null,
    images: [],
  };
}

function crearVariante(id: number): VarianteParaAgregarCarrito {
  return {
    id,
    sku: `PROD-5-${id}`,
    nombre: `Variante ${id}`,
    atributos: {},
    precio: '1000.00',
    stock: null,
  };
}
