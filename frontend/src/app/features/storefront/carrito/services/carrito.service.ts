import { Injectable, computed, signal } from '@angular/core';
import type {
  ItemCarrito,
  LineaCarrito,
  ProductoParaAgregarCarrito,
  VarianteCarrito,
  VarianteParaAgregarCarrito,
} from '../modelos/carrito.models';
import {
  buscarTramoPrecioCantidad,
  calcularAhorroTotal,
  calcularPrecioConDescuento,
  centavosDesdePrecio,
  precioBaseVigente,
  precioFormateadoDesdeCentavos,
} from '../../utils/calculo-descuento-cantidad';

const STORAGE_KEY = 'design-lila-carrito';

@Injectable({ providedIn: 'root' })
export class CarritoService {
  private readonly itemsSignal = signal<ItemCarrito[]>(this.leerCarrito());
  private readonly panelSignal = signal(false);
  readonly panelAbierto = this.panelSignal.asReadonly();

  abrirPanel(): void {
    this.panelSignal.set(true);
  }

  cerrarPanel(): void {
    this.panelSignal.set(false);
  }

  readonly items = this.itemsSignal.asReadonly();
  readonly lineas = computed<LineaCarrito[]>(() => {
    const items = this.itemsSignal();
    const cantidadesPorVariante = new Map<string, number>();
    for (const item of items) {
      const key = `${item.producto.id}:${item.variante?.id ?? 0}`;
      cantidadesPorVariante.set(key, (cantidadesPorVariante.get(key) ?? 0) + item.cantidad);
    }

    return items.map((item) => {
      const key = `${item.producto.id}:${item.variante?.id ?? 0}`;
      const regla = item.producto.descuentoCantidad ?? null;
      const tramoPrecio = buscarTramoPrecioCantidad(
        item.producto.precioPorCantidad,
        cantidadesPorVariante.get(key) ?? 0,
      );
      const porcentajeAplicado =
        !tramoPrecio && regla && (cantidadesPorVariante.get(key) ?? 0) >= regla.cantidad_minima
          ? regla.porcentaje
          : null;
      const precioUnitarioFinal = porcentajeAplicado
        ? calcularPrecioConDescuento(item.precioUnitario, porcentajeAplicado)
        : (tramoPrecio?.precio_unitario ?? item.precioUnitario);
      const ahorroTotal = porcentajeAplicado
        ? calcularAhorroTotal(item.precioUnitario, porcentajeAplicado, item.cantidad)
        : '0.00';

      return {
        ...item,
        precioUnitarioFinal,
        ahorroUnitario: precioFormateadoDesdeCentavos(
          centavosDesdePrecio(item.precioUnitario) - centavosDesdePrecio(precioUnitarioFinal),
        ),
        ahorroTotal,
        descuentoPorcentaje: porcentajeAplicado,
        precioPorCantidadAplicado: tramoPrecio !== null,
        mostrarPrecioBase:
          porcentajeAplicado !== null ||
          (tramoPrecio !== null &&
            centavosDesdePrecio(tramoPrecio.precio_unitario) <
              centavosDesdePrecio(item.precioUnitario)),
        subtotal: precioFormateadoDesdeCentavos(
          centavosDesdePrecio(precioUnitarioFinal) * item.cantidad,
        ),
      };
    });
  });
  readonly cantidadTotal = computed(() =>
    this.itemsSignal().reduce((total, item) => total + item.cantidad, 0),
  );
  readonly productosDistintos = computed(() => this.itemsSignal().length);
  readonly subtotal = computed(() =>
    formatearPrecio(
      this.lineas().reduce(
        (total, linea) => total + centavos(linea.subtotal) + centavos(linea.ahorroTotal),
        0,
      ),
    ),
  );
  readonly descuentoCantidadTotal = computed(() =>
    precioFormateadoDesdeCentavos(
      this.lineas().reduce((total, item) => total + centavos(item.ahorroTotal), 0),
    ),
  );
  readonly total = computed(() =>
    precioFormateadoDesdeCentavos(
      this.lineas().reduce((total, linea) => total + centavos(linea.subtotal), 0),
    ),
  );
  readonly estaVacio = computed(() => this.itemsSignal().length === 0);

  agregar(
    producto: ProductoParaAgregarCarrito,
    cantidad: number,
    variante: VarianteParaAgregarCarrito | null,
  ): boolean {
    const cantidadSolicitada = Math.floor(cantidad);
    if (!Number.isFinite(cantidadSolicitada) || cantidadSolicitada < 1) return false;

    const actual = this.itemsSignal();
    const varianteId = variante?.id ?? null;
    const existente = actual.find(
      (item) => item.producto.id === producto.id && (item.variante?.id ?? null) === varianteId,
    );
    const stockMaximo = variante ? variante.stock : producto.stock;
    const espacioPorStock =
      stockMaximo === null
        ? Number.POSITIVE_INFINITY
        : Math.max(0, stockMaximo - (existente?.cantidad ?? 0));
    const espacioDisponible = Math.min(999 - (existente?.cantidad ?? 0), espacioPorStock);
    const cantidadAgregada = Math.min(cantidadSolicitada, espacioDisponible);

    if (cantidadAgregada < 1) return false;

    const item: ItemCarrito = {
      producto: {
        id: producto.id,
        sku: producto.sku,
        nombre: producto.nombre,
        slug: producto.slug,
        imagen:
          producto.images.find((imagen) => imagen.es_principal === 1)?.ruta ??
          producto.images[0]?.ruta ??
          null,
        descripcionCorta: producto.descripcion_corta ?? null,
        tipoEntrega: producto.tipo_entrega,
        modoInventario: producto.modo_inventario,
        descuentoCantidad: producto.descuento_cantidad ?? null,
        precioPorCantidad: producto.precio_por_cantidad ?? [],
      },
      variante: variante ? this.copiarVariante(variante) : null,
      precioUnitario:
        variante?.precio || precioBaseVigente(producto.precio, producto.precio_oferta),
      cantidad: cantidadAgregada,
      stockMaximo,
    };

    const actualizados = existente
      ? actual.map((registro) =>
          registro.producto.id === producto.id && (registro.variante?.id ?? null) === varianteId
            ? {
                ...registro,
                precioUnitario: item.precioUnitario,
                producto: item.producto,
                cantidad: registro.cantidad + cantidadAgregada,
                stockMaximo,
              }
            : registro,
        )
      : [...actual, item];

    this.actualizar(actualizados);
    this.abrirPanel(); // línea nueva

    return true;
  }

  cambiarCantidad(productoId: number, varianteId: number | null, cantidad: number): boolean {
    const nuevaCantidad = Math.floor(cantidad);
    if (!Number.isFinite(nuevaCantidad) || nuevaCantidad < 1) return false;

    const actual = this.itemsSignal();
    const indice = actual.findIndex(
      (item) => item.producto.id === productoId && (item.variante?.id ?? null) === varianteId,
    );
    if (indice < 0) return false;

    const item = actual[indice];
    if (nuevaCantidad > 999 || (item.stockMaximo !== null && nuevaCantidad > item.stockMaximo)) {
      return false;
    }

    const actualizados = [...actual];
    actualizados[indice] = { ...item, cantidad: nuevaCantidad };
    this.actualizar(actualizados);
    return true;
  }

  quitar(productoId: number, varianteId: number | null = null): void {
    this.actualizar(
      this.itemsSignal().filter(
        (item) => item.producto.id !== productoId || (item.variante?.id ?? null) !== varianteId,
      ),
    );
  }

  vaciar(): void {
    this.actualizar([]);
  }

  totalConEnvio(costoEnvio: string): string {
    return precioFormateadoDesdeCentavos(centavos(this.total()) + centavos(costoEnvio));
  }

  private actualizar(items: ItemCarrito[]): void {
    this.itemsSignal.set(items);
    this.guardarCarrito(items);
  }

  private copiarVariante(variante: VarianteParaAgregarCarrito): VarianteCarrito {
    return {
      id: variante.id,
      sku: variante.sku,
      nombre: variante.nombre,
      atributos: { ...variante.atributos },
    };
  }

  private leerCarrito(): ItemCarrito[] {
    try {
      if (typeof localStorage === 'undefined') return [];
      const contenido: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
      if (!Array.isArray(contenido)) return [];
      return contenido
        .map((item: unknown) => normalizarItem(item))
        .filter((item: ItemCarrito | null): item is ItemCarrito => item !== null);
    } catch {
      return [];
    }
  }

  private guardarCarrito(items: ItemCarrito[]): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      }
    } catch {
      // El carrito sigue funcionando en memoria si el navegador bloquea el almacenamiento.
    }
  }
}

function normalizarItem(valor: unknown): ItemCarrito | null {
  if (!valor || typeof valor !== 'object') return null;

  const registro = valor as Record<string, unknown>;
  const cantidad = Number(registro['cantidad']);
  const precioUnitario = String(registro['precioUnitario'] ?? registro['precio'] ?? '');
  if (!Number.isInteger(cantidad) || cantidad < 1 || !Number.isFinite(Number(precioUnitario))) {
    return null;
  }

  const productoAntiguo = Number(registro['productoId']);
  const productoGuardado = registro['producto'];
  if (productoGuardado && typeof productoGuardado === 'object') {
    const producto = productoGuardado as Record<string, unknown>;
    const id = Number(producto['id']);
    if (!Number.isInteger(id) || id < 1) return null;

    const variante = normalizarVariante(registro['variante']);
    return {
      producto: {
        id,
        sku: String(producto['sku'] ?? ''),
        nombre: String(producto['nombre'] ?? ''),
        slug: String(producto['slug'] ?? ''),
        imagen: typeof producto['imagen'] === 'string' ? producto['imagen'] : null,
        descripcionCorta:
          typeof producto['descripcionCorta'] === 'string' ? producto['descripcionCorta'] : null,
        tipoEntrega: producto['tipoEntrega'] === 'digital' ? 'digital' : 'fisico',
        modoInventario: producto['modoInventario'] === 'variantes' ? 'variantes' : 'simple',
        descuentoCantidad: normalizarDescuento(producto['descuentoCantidad']),
        precioPorCantidad: normalizarPreciosPorCantidad(producto['precioPorCantidad']),
      },
      variante,
      precioUnitario,
      cantidad,
      stockMaximo: normalizarStock(registro['stockMaximo']),
    };
  }

  // Adapta el formato plano anterior para no perder carritos ya guardados.
  if (!Number.isInteger(productoAntiguo) || productoAntiguo < 1) return null;
  const varianteId =
    registro['varianteId'] === null || registro['varianteId'] === undefined
      ? null
      : Number(registro['varianteId']);
  const varianteNombre = registro['variante'];
  return {
    producto: {
      id: productoAntiguo,
      sku: '',
      nombre: String(registro['nombre'] ?? ''),
      slug: '',
      imagen: typeof registro['imagen'] === 'string' ? registro['imagen'] : null,
      descripcionCorta: null,
      tipoEntrega: 'fisico',
      modoInventario: varianteId !== null && Number.isInteger(varianteId) ? 'variantes' : 'simple',
      descuentoCantidad: null,
      precioPorCantidad: [],
    },
    variante:
      varianteId !== null && Number.isInteger(varianteId) && varianteId > 0
        ? { id: varianteId, sku: '', nombre: String(varianteNombre ?? ''), atributos: {} }
        : null,
    precioUnitario,
    cantidad,
    stockMaximo: normalizarStock(registro['stockMaximo']),
  };
}

function normalizarVariante(valor: unknown): VarianteCarrito | null {
  if (!valor || typeof valor !== 'object') return null;
  const variante = valor as Record<string, unknown>;
  const id = Number(variante['id']);
  if (!Number.isInteger(id) || id < 1) return null;
  const atributos = variante['atributos'];

  return {
    id,
    sku: String(variante['sku'] ?? ''),
    nombre: String(variante['nombre'] ?? ''),
    atributos:
      atributos && typeof atributos === 'object' && !Array.isArray(atributos)
        ? (atributos as Record<string, unknown>)
        : {},
  };
}

function normalizarStock(valor: unknown): number | null {
  if (valor === null || valor === undefined) return null;
  const stock = Number(valor);
  return Number.isInteger(stock) && stock >= 0 ? stock : null;
}

function normalizarDescuento(
  valor: unknown,
): { porcentaje: string; cantidad_minima: number } | null {
  if (!valor || typeof valor !== 'object') return null;
  const descuento = valor as Record<string, unknown>;
  const porcentaje = String(descuento['porcentaje'] ?? '');
  const cantidadMinima = Number(descuento['cantidad_minima']);
  if (
    !/^(?:0|[1-9]\d?)(?:\.\d{1,2})?$/.test(porcentaje) ||
    Number(porcentaje) <= 0 ||
    Number(porcentaje) >= 100 ||
    !Number.isInteger(cantidadMinima) ||
    cantidadMinima < 2
  ) {
    return null;
  }

  return { porcentaje, cantidad_minima: cantidadMinima };
}

function normalizarPreciosPorCantidad(valor: unknown): NonNullable<ItemCarrito['producto']['precioPorCantidad']> {
  if (!Array.isArray(valor)) return [];

  return valor
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      cantidad_desde: Number(item['cantidad_desde']),
      cantidad_hasta:
        item['cantidad_hasta'] === null ? null : Number(item['cantidad_hasta']),
      precio_unitario: String(item['precio_unitario'] ?? ''),
    }))
    .filter(
      (tier) =>
        Number.isInteger(tier.cantidad_desde) &&
        tier.cantidad_desde >= 1 &&
        tier.cantidad_desde <= 999 &&
        (tier.cantidad_hasta === null ||
          (Number.isInteger(tier.cantidad_hasta) &&
            tier.cantidad_hasta >= tier.cantidad_desde &&
            tier.cantidad_hasta <= 999)) &&
        /^(0|[1-9][0-9]{0,9})(\.[0-9]{1,2})?$/.test(tier.precio_unitario),
    )
    .sort((a, b) => a.cantidad_desde - b.cantidad_desde);
}

function centavos(precio: string): number {
  const [entero = '0', decimal = ''] = precio.split('.');
  const centavos = Number(entero) * 100 + Number((decimal + '00').slice(0, 2));
  return Number.isSafeInteger(centavos) && centavos >= 0 ? centavos : 0;
}

function formatearPrecio(valorEnCentavos: number): string {
  const entero = Math.floor(valorEnCentavos / 100);
  const decimal = String(valorEnCentavos % 100).padStart(2, '0');
  return `${entero}.${decimal}`;
}
