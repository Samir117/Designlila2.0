# Guía de componentes reutilizables

Los componentes compartidos están en `src/app/shared/components/` y son standalone. Para utilizarlos, importa cada componente que uses en el arreglo `imports` del componente o página que lo consume. Las rutas de importación dependen de la ubicación del archivo consumidor.

Los ejemplos de marcado de esta guía van en el archivo HTML del componente consumidor. No copies el marcado dentro del archivo TypeScript.

## Átomos

### `app-button`

Botón de acción con variantes de marca, tamaños, estado de carga e icono Lucide opcional.

```html
<app-button
  label="Guardar cambios"
  variant="solid"
  size="medium"
  type="submit"
  [loading]="isSaving"
  [disabled]="!form.valid"
/>

<app-button
  label="Añadir producto"
  icon="plus"
  iconPosition="start"
  variant="outline"
  (click)="addProduct()"
/>
```

- `label` es obligatorio.
- `variant`: `solid` (predeterminada), `outline` o `soft`.
- `size`: `small`, `medium` (predeterminado) o `large`.
- `type`: `button` (predeterminado), `submit` o `reset`.
- `icon`: nombre Lucide en kebab-case, por ejemplo `plus` o `log-out`; `iconPosition` lo coloca al inicio o al final.
- `disabled`, `loading` y `fullWidth` aceptan valores booleanos.
- `loading` deshabilita el botón y muestra un indicador de carga.
- `ariaLabel` permite definir un nombre accesible alternativo cuando haga falta.
- Escucha el evento nativo `(click)` en `<app-button>`.
- Tiene transición de hover y animación de presión; esta última se desactiva si el sistema solicita movimiento reducido.
- Puedes personalizarlo declarando variables CSS en el host `<app-button>`:

  ```scss
  app-button.primary-action {
    --app-button-solid-background: var(--palette-purple);
    --app-button-solid-hover-background: var(--palette-purple-light);
    --app-button-radius: var(--radius-control);
    --app-button-press-scale: 0.94;
  }
  ```

- Variables disponibles: `--app-button-solid-background`, `--app-button-solid-color`, `--app-button-solid-hover-background`, `--app-button-outline-background`, `--app-button-outline-color`, `--app-button-outline-border-color`, `--app-button-outline-hover-background`, `--app-button-soft-background`, `--app-button-soft-color`, `--app-button-soft-hover-background`, `--app-button-hover-border-color`, `--app-button-radius`, `--app-button-font-size`, `--app-button-font-weight`, `--app-button-press-scale`, `--app-button-motion-duration`, `--app-button-disabled-opacity` y `--app-button-focus-color`.

### `app-icon`

Icono Lucide decorativo, reutilizable en botones y otros controles.

```html
<app-icon name="layout-dashboard" [size]="28" />
```

- `name` es obligatorio y acepta el nombre Lucide en kebab-case, por ejemplo `layout-dashboard`, `package-search`, `book-plus`, `plus` o `log-out`.
- `size` predeterminado: `24`.
- El SVG se carga bajo demanda desde jsDelivr (`lucide-static@1.88.0`); no es necesario registrar cada icono.
- Conserva el color del texto que lo contiene y usa el trazo estándar de Lucide.
- El navegador necesita conexión a Internet y una política CSP debe permitir imágenes desde `cdn.jsdelivr.net`.

### `app-badge`

Etiqueta compacta para mostrar un estado o categoría.

```html
<app-badge label="Activo" variant="item" />
<app-badge label="Borrador" variant="neutral" size="small" />
```

- `label` es obligatorio.
- `variant`: `neutral` (predeterminada), `brand` o `item`.
- `size`: `medium` (predeterminado) o `small`.
- `appearance`: `soft` (predeterminada) u `outline`.
- Variantes semánticas adicionales: `success`, `warning`, `info` y `danger`.

### `app-input`

Campo de una línea que implementa `ControlValueAccessor`, por lo que funciona con formularios reactivos.

```html
<form [formGroup]="form">
  <app-input
    id="email"
    label="Correo electrónico"
    type="email"
    formControlName="email"
    placeholder="nombre@ejemplo.com"
    autocomplete="email"
    hint="Usaremos este correo para contactarte."
    [required]="true"
  />

  <app-input
    id="order-search"
    label="Buscar pedidos"
    [labelHidden]="true"
    icon="search"
    placeholder="Buscar pedidos..."
  />

  <app-input
    id="start-date"
    label="Fecha de inicio"
    type="date"
    formControlName="startDate"
    [min]="'2026-01-01'"
  />
</form>
```

En el TypeScript del consumidor, declara los controles y agrega `ReactiveFormsModule` y `AppInputComponent` a `imports`:

```ts
import { FormControl, FormGroup } from '@angular/forms';

readonly form = new FormGroup({
  email: new FormControl('', { nonNullable: true }),
  startDate: new FormControl('', { nonNullable: true }),
});
```

- `id` y `label` son obligatorios; usa un `id` único por campo.
- `type`: `text` (predeterminado), `email`, `password`, `search`, `tel`, `url`, `number` o `date`.
- `icon` es opcional y acepta un nombre Lucide; `iconPosition` permite ubicarlo al inicio (predeterminado) o al final.
- `labelHidden` oculta visualmente la etiqueta sin quitarla del árbol accesible; sigue siendo obligatorio proporcionar un texto de etiqueta.
- `placeholder`, `hint`, `error` y `autocomplete` son opcionales.
- `required`, `disabled` y `readOnly` permiten configurar el estado del campo.
- `min`, `max` y `step` se pasan como cadenas y son útiles para fechas y números.
- También se puede enlazar con `[formControl]="control"` en vez de `formControlName`.
- El formulario puede controlar el estado deshabilitado. Los mensajes de error y ayuda se asocian al campo para lectores de pantalla.

### `app-textarea`

Campo multilínea que implementa `ControlValueAccessor` y se conecta a formularios reactivos igual que `app-input`.

```html
<app-textarea
  id="description"
  label="Descripción"
  formControlName="description"
  placeholder="Describe el producto"
  [rows]="5"
  [maxLength]="500"
  hint="Máximo 500 caracteres."
/>
```

- `id` y `label` son obligatorios.
- `rows` predeterminado: `4`; `maxLength` es opcional.
- Admite `placeholder`, `hint`, `error`, `required`, `disabled` y `readOnly`.
- Requiere `AppTextareaComponent` y `ReactiveFormsModule` en el componente consumidor.

### `app-select`

Selector de una opción, conectado a formularios reactivos.

```html
<app-select
  id="category"
  label="Categoría"
  formControlName="category"
  [options]="categoryOptions"
  placeholder="Selecciona una categoría"
  [required]="true"
/>
```

Las opciones tienen un `label`, un `value` de tipo string y pueden deshabilitarse individualmente. El tipo `AppSelectOption` está exportado desde `app-select.component.ts`; impórtalo usando la ruta relativa desde tu archivo.

```ts
readonly categoryOptions: AppSelectOption[] = [
  { label: 'Accesorios', value: 'accessories' },
  { label: 'Papelería', value: 'stationery' },
  { label: 'Temporalmente no disponible', value: 'unavailable', disabled: true },
];
```

- `id`, `label` y `options` son obligatorios.
- `placeholder` predeterminado: `Selecciona una opción`.
- Admite `hint`, `error`, `required`, `disabled` y `labelHidden`; esta última conserva la etiqueta para lectores de pantalla.
- Mantiene un `<select>` nativo y muestra una flecha Lucide para distinguir visualmente el desplegable.
- Importa `AppSelectComponent` y `ReactiveFormsModule` en el consumidor.

## Moléculas

### `app-navigation-item`

Elemento visual de navegación lateral con icono, estado activo automático y enlace opcional.

```html
<nav aria-label="Menú de administración">
  <app-navigation-item
    label="Dashboard"
    icon="layout-dashboard"
    [active]="selectedSection() === 'dashboard'"
    (activate)="selectSection('dashboard')"
  />
  <app-navigation-item
    label="Gestionar Productos"
    icon="package-search"
    [active]="selectedSection() === 'productos'"
    (activate)="selectSection('productos')"
  />
</nav>
```

- `label` e `icon` son obligatorios; `icon` acepta el nombre Lucide en kebab-case.
- `active` marca visualmente la sección actual y agrega `aria-current="page"`.
- `(activate)` emite al pulsar el botón; el componente consumidor decide qué contenido mostrar y actualiza `active`.

### `app-card`

Contenedor visual que proyecta el contenido que coloques entre sus etiquetas.

```html
<app-card
  variant="elevated"
  width="32%"
  minHeight="16rem"
  layout="flex"
  direction="column"
  justifyContent="space-between"
  gap="1rem"
  padding="1.5rem"
>
  <h2>Resumen de pedidos</h2>
  <p>Los pedidos recientes aparecerán aquí.</p>
  <app-button label="Ver pedidos" variant="outline" />
</app-card>
```

- `variant`: `outlined` (predeterminada), `elevated` o `flat`.
- `padding`: `none`, `small`, `medium` (predeterminado), `large` o cualquier valor CSS como `1.5rem` o `var(--space-6)`.
- `width`, `height`, `minWidth`, `maxWidth`, `minHeight` y `maxHeight` aceptan valores CSS con unidades, porcentajes, `auto`, `min()`, `max()` o `clamp()`.
- `borderRadius` permite personalizar el radio con cualquier valor CSS; si se omite, conserva el radio de marca.
- `layout` define cómo se organizan los hijos directos: `block` (predeterminado), `flex` o `grid`.
- Para Flexbox: `direction` (`row`, `column`, `row-reverse`, `column-reverse`), `wrap`, `gap`, `alignItems` y `justifyContent`.
- Para Grid: `gridTemplateColumns`, `gridTemplateRows`, `gap`, `alignItems` y `justifyContent`.
- Cuando se proyectan varios elementos, cada hijo directo se convierte en un elemento flex/grid. Usa un `<div>` para agrupar contenido que deba permanecer junto.
- No tiene contenido predeterminado; la vista interior se define mediante proyección de contenido.

### `app-pagination`

Control de paginación. Recibe la página actual y el total; emite la página seleccionada para que el componente consumidor actualice sus datos.

```html
<app-pagination
  [currentPage]="currentPage()"
  [totalPages]="totalPages"
  ariaLabel="Páginas de productos"
  (pageChange)="currentPage.set($event)"
/>
```

En el TypeScript del consumidor, por ejemplo:

```ts
import { signal } from '@angular/core';

readonly currentPage = signal(1);
readonly totalPages = 12;
```

- `currentPage` predeterminada: `1`; `totalPages` predeterminado: `0`.
- `ariaLabel` predeterminado: `Paginación`.
- `(pageChange)` emite un número cuando la selección cambia. El consumidor debe actualizar `currentPage` y cargar o filtrar los datos correspondientes.
- Para más de siete páginas, muestra una selección compacta con puntos suspensivos.

### `app-table`

Tabla de datos accesible y adaptable, con columnas configurables, estados y acciones por fila.

```html
<app-table
  [columns]="orderColumns"
  [rows]="orders()"
  [actions]="orderActions"
  rowKey="reference"
  rowLabelKey="reference"
  ariaLabel="Pedidos recientes"
  emptyMessage="Aún no hay pedidos."
  (actionClick)="handleOrderAction($event)"
/>
```

```ts
import type {
  AppTableAction,
  AppTableColumn,
  AppTableRow,
} from './shared/components/molecules/app-table/app-table.component';

readonly orderColumns: readonly AppTableColumn[] = [
  { key: 'reference', label: '# Orden' },
  { key: 'date', label: 'Fecha' },
  { key: 'customer', label: 'Nombre' },
  {
    key: 'status',
    label: 'Estado',
    statusMap: {
      pending: { label: 'Pendiente', variant: 'danger' },
      delivered: { label: 'Entregado', variant: 'success' },
    },
  },
  { key: 'total', label: 'Total', align: 'end' },
];

readonly orders: readonly AppTableRow[] = [
  {
    reference: '123456',
    date: '01/12/2026',
    customer: 'Samir Rojas Acosta',
    status: 'pending',
    total: '$40.000',
  },
];

readonly orderActions: readonly AppTableAction[] = [
  { id: 'edit', label: 'Editar pedido', icon: 'pencil' },
];
```

- `columns` es obligatorio; cada columna recibe `key`, `label` y, opcionalmente, `align` (`start`, `center` o `end`) y `statusMap`.
- `rows` admite valores de texto, números o `null`; prepara fechas y valores monetarios en el componente consumidor.
- `statusMap` convierte valores de estado en etiquetas y variantes de `app-badge`; los estados no mapeados se muestran como etiquetas neutrales.
- `actions` es opcional; cada acción incluye `id`, `label` e icono Lucide. `(actionClick)` emite el `actionId` y la fila para que el consumidor decida qué hacer.
- `rowKey` identifica filas para su seguimiento y `rowLabelKey` añade el identificador de fila al nombre accesible de cada acción.
- `caption`, `ariaLabel` y `emptyMessage` permiten describir la tabla y su estado vacío.
- En pantallas estrechas, la tabla conserva sus columnas y permite desplazamiento horizontal.

### `app-filter-chips`

Grupo desplazable de botones de filtro. La selección se controla desde el componente consumidor.

```html
<app-filter-chips
  [options]="statusOptions"
  [selectedValue]="selectedStatus()"
  ariaLabel="Filtrar pedidos por estado"
  (selectionChange)="selectedStatus.set($event)"
/>
```

```ts
import { signal } from '@angular/core';

readonly statusOptions: AppFilterOption[] = [
  { label: 'Todos', value: 'all' },
  { label: 'Pendientes', value: 'pending' },
  { label: 'Enviados', value: 'shipped' },
  { label: 'Archivados', value: 'archived', disabled: true },
];
readonly selectedStatus = signal<string | null>('all');
```

- `options` es obligatorio; cada opción contiene `label`, `value` y, opcionalmente, `disabled`. `AppFilterOption` está exportado desde `app-filter-chips.component.ts`.
- `selectedValue` predeterminado: `null`; `ariaLabel` predeterminado: `Filtros`.
- `(selectionChange)` emite el `value` seleccionado. Actualiza `selectedValue` desde el consumidor para reflejar la selección.
- Incluye controles para desplazar horizontalmente la lista cuando las opciones no caben.

## Organismos

### `app-page-header`

Encabezado de página con un título principal `h1`, texto contextual y un espacio opcional para acciones.

```html
<app-page-header
  eyebrow="Catálogo"
  title="Productos"
  description="Administra los productos disponibles en la tienda."
>
  <app-button label="Añadir producto" icon="plus" (click)="createProduct()" />
</app-page-header>
```

- `title` es obligatorio.
- `eyebrow` y `description` son opcionales; si están vacíos, no se muestran.
- El contenido hijo se proyecta en el espacio de acciones sin requerir atributos especiales. Importa también los componentes que utilices, como `AppButtonComponent`.
- Está pensado para el encabezado principal de una página, por lo que genera un `h1`.

## Formularios reactivos

`app-input`, `app-textarea` y `app-select` implementan `ControlValueAccessor`. Añade `ReactiveFormsModule` y los componentes utilizados al arreglo `imports` del consumidor. Luego enlázalos con `formControlName` dentro de un formulario con `[formGroup]` o con `[formControl]` directamente.

Los componentes usan los tokens de diseño globales y mantienen sus archivos TypeScript, HTML y SCSS separados.
