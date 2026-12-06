# Arquitectura y Design System

Este documento describe la aplicación Angular, sus capas y el catálogo de UI. Los componentes compartidos se exportan desde `src/app/shared/components/index.ts`; las composiciones específicas se documentan junto a su feature.

## Arquitectura general

```text
src/
├── app/
│   ├── core/                 # Servicios e infraestructura global
│   ├── features/             # Páginas, estado y reglas propias de cada área
│   ├── shared/
│   │   └── components/       # Biblioteca visual reutilizable
│   ├── app.config.ts
│   └── app.routes.ts
├── environments/             # Configuración por entorno
└── styles/                   # Tokens Sass y estilos globales
```

### Responsabilidades

- **`core/`** contiene infraestructura singleton —por ejemplo, cliente HTTP y configuración transversal—. No contiene estilos de páginas.
- **`features/<feature>/`** contiene rutas, páginas, modelos, estado y acceso a datos específicos del área. Una feature puede importar componentes de `shared`, pero `shared` no debe depender de una feature.
- **`shared/components/`** contiene componentes visuales standalone sin lógica de negocio, con API pública tipada y estilos basados en tokens.
- **`features/<feature>/ui/`** contiene composiciones y controles exclusivos de esa funcionalidad, como el elemento de menú del administrador y la navegación de la tienda.
- **`styles/`** centraliza escalas Sass y Custom Properties CSS. Los estilos globales entran por `styles/styles.scss`.

Los componentes UI reciben datos y emiten eventos; no llaman a servicios de dominio ni conocen rutas, modelos de backend o endpoints. Las páginas de `features` conectan esos eventos con la lógica de la aplicación.

## Convenciones

- Componentes Angular standalone: clase `AppNombre`, selector `app-nombre`, carpeta por componente y archivos `nombre.ts`, `nombre.html` y `nombre.scss`.
- Los tipos compartidos usan nombres descriptivos (`TableColumn<T>`, `BadgeVariant`); evitar `any`.
- Usar `input()`, `output()` y `model()` con tipos y valores predeterminados explícitos. Los formularios reutilizables implementan `ControlValueAccessor`.
- Importar UI transversal desde `shared/components`; mantener las composiciones específicas junto a su feature.
- Mantener la presentación y los estados visuales en el componente; mantener el acceso HTTP y las reglas de negocio en la feature.

## Design Tokens

Los parciales Sass de `src/styles/` definen colores, tipografía, espaciado, radios, sombras, breakpoints y transiciones. `_variables.scss` los reexporta y `styles.scss` genera las Custom Properties globales.

En SCSS de componentes:

```scss
@use 'styles/variables' as tokens;

.panel {
  padding: tokens.$space-4;
  border-radius: tokens.$radius-card;
  color: var(--color-body);
}
```

En CSS:

```css
.panel {
  color: var(--color-body);
  background: var(--color-background);
  box-shadow: var(--shadow-sm);
}
```

No añadir valores literales cuando exista un token equivalente. Breakpoints se consumen como variables Sass en `@media`; no pueden sustituirse por Custom Properties dentro de esas condiciones.

## Reglas para crear componentes

1. Antes de crear un selector, buscar si existe uno con la misma responsabilidad; ampliar el componente canónico antes que duplicarlo.
2. Crear la carpeta bajo `shared/components/<nombre>/` para UI transversal, o dentro de la feature si representa una sola funcionalidad.
3. Definir inputs, outputs, modelos y tipos públicos explícitos; incluir defaults y estados de carga, error, vacío y disabled cuando correspondan.
4. Usar tokens y estilos encapsulados. No introducir colores, escalas o breakpoints independientes.
5. Implementar etiquetas, roles, estados ARIA y navegación por teclado de acuerdo con el patrón HTML nativo.
6. Agregar pruebas para el comportamiento observable del componente y documentar la API en este catálogo.
7. Exportar los componentes verdaderamente compartidos y sus tipos desde `shared/components/index.ts`. Los componentes exclusivos de una feature se importan desde su carpeta y no se reexportan globalmente.

## Reglas de reutilización y separación

- **Shared:** patrones visuales y controles independientes de una feature (button, input, badge, table, modal, etc.).
- **Features:** composición de controles, columnas concretas, formatos del dominio, handlers, modelos y servicios.
- Una tabla compartida recibe `columns` y `data`; la feature configura esas columnas y usa `appTableCell` para personalizar celdas, por ejemplo, para mostrar un badge.
- Un modal compartido controla el diálogo y proyecta contenido. Título, formulario y acciones de negocio permanecen en la feature que lo abre.
- No crear un nuevo `app-*` para resolver un estilo de una sola página si basta con una variante o una plantilla proyectada.

## Catálogo de componentes

Los componentes del catálogo se importan individualmente en cada componente standalone consumidor.

### `app-button` — `AppButton`

Botón nativo con variantes visuales, icono, estado de carga y evento tipado.

| Input             | Tipo / valores                                               | Default                                            |
| ----------------- | ------------------------------------------------------------ | -------------------------------------------------- |
| `label`           | `string \| null`                                             | `null` (se usa el contenido proyectado)            |
| `icon`            | `IconName \| null`                                           | `null`                                             |
| `size`            | `sm \| md \| lg`                                             | `md`                                               |
| `variant`         | `primary \| secondary \| danger \| outline \| ghost \| soft` | `primary` (`soft` comparte estilo con `secondary`) |
| `disabled`        | `boolean`                                                    | `false`                                            |
| `loading`, `busy` | `boolean`                                                    | `false`                                            |
| `type`            | `button \| submit \| reset`                                  | `button`                                           |
| `fullWidth`       | `boolean`                                                    | `false`                                            |
| `aria-label`      | `string \| null`                                             | `null` (usa `label` si existe)                     |

**Output:** `clicked: MouseEvent`.

```html
<app-button label="Guardar" icon="plus" size="lg" (clicked)="save()" />
<app-button label="Enviando" [loading]="saving()" />
```

```ts
import { AppButton } from '../shared/components';

readonly saving = signal(false);
save(): void {
  this.saving.set(true);
}
```

El botón se deshabilita con `disabled`, `loading` o `busy`; comunica carga con `aria-busy`. Para un botón solo con icono, proporcionar `aria-label`.

### `app-input` — `AppInput`

Campo de texto con `ControlValueAccessor`, mensajes asociados y atributos de formulario.

| Input                              | Tipo / valores                                                        | Default                  |
| ---------------------------------- | --------------------------------------------------------------------- | ------------------------ |
| `id`                               | `string \| null`                                                      | `null` (ID autogenerado) |
| `label`                            | `string`                                                              | requerido                |
| `placeholder`                      | `string`                                                              | `''`                     |
| `type`                             | `text \| email \| password \| number \| search \| tel \| url \| date` | `text`                   |
| `size`                             | `sm \| md \| lg`                                                      | `md`                     |
| `disabled`, `readonly`, `required` | `boolean`                                                             | `false`                  |
| `icon`                             | `IconName \| null`                                                    | `null`                   |
| `error`                            | `string \| null`                                                      | `null`                   |
| `helperText`                       | `string`                                                              | `''`                     |
| `autocomplete`                     | `string \| null`                                                      | `null`                   |
| `inputmode`                        | valor HTML `inputMode` \| `null`                                      | `null`                   |

**Output:** `valueChange: string`. El valor, touched y disabled también se integran mediante `ControlValueAccessor`.

```html
<app-input label="Correo" type="email" formControlName="email" />
<app-input label="SKU" [error]="skuError()" helperText="Código único." />
```

```ts
readonly form = new FormGroup({
  email: new FormControl('', { nonNullable: true, validators: [Validators.email] }),
});
```

La etiqueta es obligatoria. `error` genera `aria-invalid`, `aria-describedby` y un mensaje `role="alert"`; el texto auxiliar también queda asociado al control.

### `app-select` — `AppSelect`

Selector nativo simple o múltiple, con búsqueda opcional y `ControlValueAccessor`.

| Input                                | Tipo / valores            | Default                  |
| ------------------------------------ | ------------------------- | ------------------------ |
| `id`                                 | `string \| null`          | `null` (ID autogenerado) |
| `label`                              | `string`                  | requerido                |
| `placeholder`                        | `string`                  | `Selecciona una opción`  |
| `options`                            | `readonly SelectOption[]` | requerido                |
| `disabled`, `searchable`, `multiple` | `boolean`                 | `false`                  |
| `error`                              | `string \| null`          | `null`                   |

`SelectOption` es `{ label: string; value: string \| number; disabled?: boolean }`.
**Output:** `valueChange: SelectControlValue`, donde `SelectControlValue` es `string | number | (string | number)[] | null`. También integra formularios Angular.

```html
<app-select
  label="Categoría"
  formControlName="category"
  [options]="categories"
  [searchable]="true"
/>
```

```ts
readonly categories: SelectOption[] = [
  { label: 'Decoración', value: 'decor' },
  { label: 'Digital', value: 'digital', disabled: true },
];
```

La búsqueda filtra las opciones disponibles; el selector conserva valores previamente seleccionados al filtrar en modo múltiple. La etiqueta y el error se asocian al control.

### `app-badge` — `AppBadge`

Etiqueta compacta de estado o clasificación. No decide el significado de negocio: la feature elige el texto y la variante.

| Input     | Tipo / valores                                    | Default   |
| --------- | ------------------------------------------------- | --------- |
| `label`   | `string`                                          | requerido |
| `icon`    | `IconName \| null`                                | `null`    |
| `variant` | `success \| warning \| danger \| info \| neutral` | `neutral` |
| `size`    | `sm \| md \| lg`                                  | `md`      |

**Outputs:** ninguno.

```html
<app-badge [label]="statusLabel" [variant]="statusVariant" size="sm" />
```

```ts
readonly statusVariant: BadgeVariant = 'success';
readonly statusLabel = 'Entregado';
```

Mantener el texto visible; el color no debe ser la única señal del estado. Los iconos decorativos se ocultan a tecnologías de asistencia a menos que tengan una etiqueta.

### `app-card` — `AppCard`

Contenedor visual que proyecta contenido.

| Input     | Tipo / valores                | Default   |
| --------- | ----------------------------- | --------- |
| `padding` | `none \| sm \| md \| lg`      | `md`      |
| `variant` | `default \| outlined \| soft` | `default` |
| `shadow`  | `none \| sm \| md \| lg`      | `none`    |
| `width`   | CSS `string`                  | `100%`    |
| `height`  | CSS `string`                  | `auto`    |

**Outputs:** ninguno.

```html
<app-card padding="lg" variant="outlined" shadow="sm">
  <h2>Resumen</h2>
</app-card>
```

```ts
import { AppCard } from '../shared/components';
// Añadir AppCard a imports del componente standalone consumidor.
```

El componente no impone roles; el contenido proyectado debe proporcionar una jerarquía semántica adecuada.

### `app-modal` — `AppModal`

Diálogo nativo reutilizable que sincroniza su apertura y proyecta contenido.

| Input / model | Tipo / valores      | Default   |
| ------------- | ------------------- | --------- |
| `open`        | `boolean` (`model`) | `false`   |
| `aria-label`  | `string`            | requerido |

**Output del model:** `openChange: boolean`.

```html
<app-modal [(open)]="showDialog" aria-label="Confirmar eliminación">
  <h2>¿Eliminar el registro?</h2>
  <app-button label="Cerrar" variant="ghost" (clicked)="showDialog = false" />
</app-modal>
```

```ts
readonly showDialog = signal(false);
```

Escape y clic en el fondo cierran el diálogo; el contenido interno no cierra el modal automáticamente. El nombre accesible es obligatorio. Mantener los formularios y acciones de negocio en la feature que proyecta el contenido.

### `app-icon` — `AppIcon`

Renderiza iconos Lucide dinámicos desde la lista permitida, sin inicializadores externos.

| Input         | Tipo / valores                                                                                      | Default   |
| ------------- | --------------------------------------------------------------------------------------------------- | --------- |
| `name`        | `IconName`                                                                                          | requerido |
| `size`        | `sm \| md \| lg \| xl`                                                                              | `md`      |
| `color`       | `accent \| background \| body \| danger \| heading \| info \| lilac \| muted \| success \| warning` | `body`    |
| `strokeWidth` | `number`                                                                                            | `2`       |
| `label`       | `string \| null`                                                                                    | `null`    |

`IconName`: `book-check`, `box`, `layout-dashboard`, `monitor-play`, `package`, `package-open`, `package-search`, `pencil`, `plus`, `search`, `shopping-cart`, `trash-2`.
**Outputs:** ninguno.

```html
<app-icon name="search" size="sm" color="accent" />
<app-icon name="shopping-cart" label="Carrito de compras" />
```

```ts
readonly searchIcon: IconName = 'search';
```

Sin `label`, el SVG es decorativo (`aria-hidden`). Con `label`, se expone como imagen accesible.

### `app-table` — `AppTable<T>`

Tabla responsive con datos tipados, celdas personalizables, estados, acciones, ordenamiento y paginación opcional.

| Input / model            | Tipo                                           | Default                            |
| ------------------------ | ---------------------------------------------- | ---------------------------------- |
| `caption`                | `string`                                       | requerido                          |
| `columns`                | `readonly (string \| TableColumn<T>)[]`        | requerido                          |
| `data`                   | `readonly T[] \| null`                         | `null` (modo de proyección legado) |
| `actions`                | `readonly TableRowAction<T>[]`                 | `[]`                               |
| `loading`                | `boolean`                                      | `false`                            |
| `loadingMessage`         | `string`                                       | `Cargando registros...`            |
| `emptyMessage`           | `string`                                       | `No hay registros para mostrar.`   |
| `sortable`, `pagination` | `boolean`                                      | `false`                            |
| `sortMode`               | `client \| server`                             | `client`                           |
| `trackBy`                | `((row: T, index: number) => unknown) \| null` | `null`                             |
| `currentPage`            | `number` (`model`)                             | `1`                                |
| `pageSize`               | `number` (`model`)                             | `10`                               |
| `totalItems`             | `number \| null`                               | `null`                             |

`TableColumn<T>` incluye `key` (clave de `T`), `header`, `type` (`text | number | date | currency | boolean`), `sortable`, `align` (`start | center | end`) y `formatter(value, row)`. `TableRowAction<T>` incluye `id`, `label`, `icon`, `variant` y `disabled` (booleano o función por fila).

**Outputs:** `actionClick: { actionId, row }`, `sortChange: { key, direction }`, `pageChange: number`; los models exponen además `currentPageChange` y `pageSizeChange`.

```html
<app-table
  caption="Pedidos"
  [columns]="columns"
  [data]="orders"
  [actions]="actions"
  [pagination]="true"
  (actionClick)="handleAction($event)"
>
  <ng-template appTableCell="status" let-value="value">
    <app-badge [label]="statusLabel(value)" variant="info" size="sm" />
  </ng-template>
</app-table>
```

```ts
interface OrderRow { id: number; reference: string; status: string; }
readonly columns: TableColumn<OrderRow>[] = [
  { key: 'reference', header: 'Orden', align: 'start' },
  { key: 'status', header: 'Estado' },
];
readonly actions: TableRowAction<OrderRow>[] = [
  { id: 'inspect', label: 'Ver', icon: 'search' },
];
```

Usar `data` para el renderizado tipado; `appTableCell` personaliza solo las celdas complejas. El modo legado con `<tbody>` proyectado se mantiene por compatibilidad y no debe mezclarse con `data`. El contenedor permite desplazamiento horizontal, foco por teclado y un caption accesible. En modo server, la feature debe actualizar los datos al recibir `sortChange` o eventos de paginación.

### `app-pagination` — `AppPagination`

Controles accesibles de página y tamaño de página.

| Input             | Tipo                | Default             |
| ----------------- | ------------------- | ------------------- |
| `currentPage`     | `number`            | `1`                 |
| `totalPages`      | `number`            | `1`                 |
| `pageSize`        | `number`            | `10`                |
| `totalItems`      | `number`            | `0`                 |
| `pageSizeOptions` | `readonly number[]` | `[10, 25, 50, 100]` |

**Outputs:** `pageChange: number`, `pageSizeChange: number`.

```html
<app-pagination
  [currentPage]="page()"
  [totalPages]="pageCount"
  [pageSize]="pageSize()"
  [totalItems]="totalItems"
  (pageChange)="page.set($event)"
  (pageSizeChange)="pageSize.set($event)"
/>
```

```ts
readonly page = signal(1);
readonly pageSize = signal(10);
```

Normaliza valores no positivos o no enteros, limita la página a los bordes disponibles y deshabilita la navegación correspondiente. El resumen de resultados se anuncia con `aria-live`.

### `app-dropdown` — `AppDropdown`

Menú de selección con iconos, opciones deshabilitables, teclado y cierre externo.

| Input / model | Tipo                              | Default       |
| ------------- | --------------------------------- | ------------- |
| `options`     | `readonly DropdownOption[]`       | requerido     |
| `placeholder` | `string`                          | `Seleccionar` |
| `disabled`    | `boolean`                         | `false`       |
| `selected`    | `DropdownValue \| null` (`model`) | `null`        |

`DropdownOption` es `{ label: string; value: string | number; icon?: IconName; disabled?: boolean }`.
**Outputs:** `selectionChange: DropdownValue` y `selectedChange: DropdownValue | null` (model).

```html
<app-dropdown
  [options]="menuOptions"
  [(selected)]="selectedAction"
  (selectionChange)="runAction($event)"
/>
```

```ts
readonly menuOptions: DropdownOption[] = [
  { label: 'Editar', value: 'edit', icon: 'pencil' },
  { label: 'Eliminar', value: 'delete', icon: 'trash-2', disabled: true },
];
readonly selectedAction = signal<DropdownValue | null>(null);
```

Usa roles de menú y `aria-expanded`; Escape cierra y devuelve el foco. Flechas, Home y End recorren solo opciones habilitadas; el clic fuera cierra el menú.

### `app-loading` — `AppLoading`

Indicador de actividad con texto opcional.

| Input        | Tipo / valores           | Default                             |
| ------------ | ------------------------ | ----------------------------------- |
| `size`       | `sm \| md \| lg`         | `md`                                |
| `variant`    | `spinner \| dots \| bar` | `spinner`                           |
| `message`    | `string`                 | `''`                                |
| `aria-label` | `string \| null`         | `null` (usa `message` o `Cargando`) |

**Outputs:** ninguno.

```html
<app-loading size="sm" variant="dots" message="Cargando productos..." />
```

```ts
readonly loading = signal(true);
```

El estado se expone como `role="status"`, `aria-live="polite"` y `aria-busy="true"`. Usar un mensaje que explique qué se está cargando cuando el contexto no sea evidente.

### `app-tooltip` — `AppTooltip`

Ayuda contextual proyectada, visible al pasar el puntero o recibir foco.

| Input      | Tipo / valores                   | Default   |
| ---------- | -------------------------------- | --------- |
| `text`     | `string`                         | requerido |
| `position` | `top \| bottom \| left \| right` | `top`     |
| `active`   | `boolean`                        | `true`    |

**Outputs:** ninguno.

```html
<app-tooltip text="Editar el producto" position="top">
  <button type="button" aria-label="Editar"><app-icon name="pencil" /></button>
</app-tooltip>
```

```ts
readonly helpEnabled = signal(true);
```

El contenido usa `role="tooltip"` y se relaciona con el host mediante `aria-describedby`. Debe complementar, no reemplazar, el nombre o la instrucción visible del control.

### `appTableCell` — `AppTableCellTemplate`

Directiva standalone para asociar un `ng-template` a una columna de `AppTable`.

| Input          | Tipo / valores              | Default   |
| -------------- | --------------------------- | --------- |
| `appTableCell` | `string` (clave de columna) | requerido |

**Outputs:** ninguno. El contexto incluye `value: unknown`, `row`/`$implicit` y `column` (`key`, `header`, `type`).

```html
<ng-template appTableCell="status" let-value="value" let-row="row">
  <app-badge [label]="formatStatus(value, row)" variant="info" />
</ng-template>
```

```ts
formatStatus(value: unknown): string {
  return typeof value === 'string' ? value : '—';
}
```

El valor de la celda es `unknown`: estrecharlo con guards antes de usarlo y dejar la regla de presentación específica en la feature.

## Componentes de composición y controles de sitio

Los controles compartidos se exportan desde `shared/components`; las composiciones exclusivas permanecen dentro de su funcionalidad.

- **`AppMenuItem` (`app-menu-item`):** está en `features/admin/ui/menu-item/`; recibe `section`, `iconName: IconName` y `label` requeridos; `selected=false`, `width='100%'`, `iconSize='md'`, `iconColor='heading'`, `iconLabel=null`, `textColor=null`; emite `select: string`. Botón con `aria-pressed`.
- **`AppPageHeader` (`app-page-header`):** se exporta desde `shared/components`; `title` requerido, `eyebrow=''` y `description=''`; sin outputs. Renderiza un `header`, un `h1` y textos opcionales.
- **`AppSearch` (`app-search`):** se exporta desde `shared/components`; `label='Buscar'`, `placeholder='Buscar...'`, `iconName=null`, `iconPosition='start' | 'end'` (default `start`), `iconSize='sm'`, `iconColor='muted'`, `disabled=false`; model `value=''` (output `valueChange`) y output `search: string`. Emite el texto recortado al enviar o pulsar Enter; el input tiene nombre accesible.
- **`FeedbackPanel` (`app-feedback-panel`):** se exporta desde `shared/components`; `title` requerido, `message=''`, `tone='neutral' | 'error'` (default `neutral`); proyecta contenido y usa `role=status/alert` con anuncio accesible.
- **`AppNavbar` (`app-navbar`):** está en `features/storefront/ui/navbar/`; compone la navegación de tienda, icono y búsqueda, sin inputs ni outputs.

## Pruebas y comprobaciones

El workspace usa el unit-test builder de Angular con Vitest y jsdom. Los tests de UI no necesitan iniciar la aplicación ni contactar servicios reales; los servicios en pruebas de páginas deben ser mockeados.

```powershell
npm test
npx ngc --noEmit -p tsconfig.app.json
```

El proyecto no declara un target de lint. Prettier está disponible para comprobar formato. El build estándar produce rutas estáticas y el prerender del catálogo puede requerir datos de API; no usarlo como prueba local aislada cuando el backend no esté disponible.
