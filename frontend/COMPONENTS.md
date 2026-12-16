# Guía de componentes reutilizables

Los componentes compartidos están en `src/app/shared/components/` y son standalone. Para utilizarlos, importa cada componente que uses en el arreglo `imports` del componente o página que lo consume. Las rutas de importación dependen de la ubicación del archivo consumidor.

Los ejemplos de marcado de esta guía van en el archivo HTML del componente consumidor. No copies el marcado dentro del archivo TypeScript.

## Pipe compartido de moneda

`MonedaPipe` (`src/app/shared/pipes/moneda.pipe.ts`) está disponible como pipe standalone. Impórtalo en `imports` del componente que lo usa y aplica `moneda` a cualquier importe que se muestre:

```ts
import { Component } from '@angular/core';
import { MonedaPipe } from '../../../../../shared/pipes/moneda.pipe';

@Component({
  standalone: true,
  imports: [MonedaPipe],
  templateUrl: './orders.component.html',
  styleUrl: './orders.component.scss',
})
export class OrdersComponent {}
```

```html
{{ pedido.total | moneda }}
{{ tarifa.shipping_cost | moneda }}
{{ importeEnDolares | moneda: 'USD' }}
```

El código de moneda es opcional y por defecto es `COP`. El formato usa el locale `es-CO`, el símbolo estrecho de la moneda y entre cero y dos decimales. Acepta valores `number` y cadenas decimales; para `null`, `undefined`, una cadena vacía o un valor no numérico muestra `Precio no disponible`. Usa el pipe en valores de solo lectura; conserva los campos de entrada como números decimales sin símbolos para no alterar la edición ni el payload enviado al backend.

## Ejemplo completo: formulario reactivo

Define las reglas de validación en los controles del `FormGroup`. Al enviar, marca los campos como tocados para mostrar los errores y continúa solo si el formulario es válido.

TypeScript del consumidor:

```ts
import { Component, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { AppFormFieldErrorComponent } from '../../../../shared/components/atoms/app-form-field-error/app-form-field-error.component';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, AppFormFieldErrorComponent],
  templateUrl: './customer-form.component.html',
  styleUrl: './customer-form.component.scss',
})
export class CustomerFormComponent {
  protected readonly submitted = signal(false);
  protected readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(190)],
    }),
  });

  protected submit(): void {
    this.submitted.set(true);
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      return;
    }

    const values = this.form.getRawValue();
    // Envía values al servicio de la funcionalidad.
  }
}
```

HTML del consumidor:

```html
<form [formGroup]="form" (ngSubmit)="submit()" novalidate>
  <label for="customer-email">Correo electrónico</label>
  <input
    id="customer-email"
    type="email"
    formControlName="email"
    autocomplete="email"
    [attr.aria-invalid]="form.controls.email.invalid && (form.controls.email.touched || submitted())"
    aria-describedby="customer-email-error"
  />
  <app-form-field-error
    id="customer-email-error"
    [control]="form.controls.email"
    label="Correo electrónico"
    [submitted]="submitted()"
  />

  <button type="submit">Guardar</button>
</form>
```

- Importa `ReactiveFormsModule` y los componentes reutilizables usados por la plantilla.
- Usa `Validators` para declarar reglas por control; las reglas dependen del formulario y no se definen en el componente de errores.
- `markAllAsTouched()` permite mostrar los errores al intentar enviar, incluidos los campos que no recibieron foco.
- El componente de error muestra el mensaje y el `aria-describedby` del campo lo asocia con la entrada.
- Si el formulario es válido, envía `form.getRawValue()` mediante el servicio de su funcionalidad.

## Errores de API

Usa `MensajeErrorService` para convertir la respuesta del backend o un error de conexión en un mensaje para la persona usuaria. Usa `AppErrorMessageComponent` para mostrarlo de forma consistente y accesible. Ambos son reutilizables e independientes: el servicio interpreta el error y el componente solo lo presenta.

En cada consumidor standalone, importa el servicio e importa el componente visual en `imports`:

```ts
import { Component, inject, signal } from '@angular/core';
import { MensajeErrorService } from '../../../../core/api/mensaje-error.service';
import { AppErrorMessageComponent } from '../../../../shared/components/molecules/app-error-message/app-error-message.component';

@Component({
  standalone: true,
  imports: [AppErrorMessageComponent],
  templateUrl: './shipping-rates.page.html',
})
export class ShippingRatesPage {
  private readonly mensajeError = inject(MensajeErrorService);
  protected readonly errorApi = signal<string | null>(null);

  protected manejarError(error: unknown): void {
    this.errorApi.set(this.mensajeError.obtener(error));
  }
}
```

Llama al método desde el callback `error` de la solicitud:

```ts
error: (error: unknown) => this.manejarError(error),
```

Muestra el mensaje en la plantilla:

```html
<app-error-message [message]="errorApi()" />
```

`message` acepta `string | null`; si es `null` o vacío, no muestra nada. El mensaje se anuncia con `role="alert"`. Limpia la señal al iniciar una nueva solicitud para retirar el error anterior.

`obtener(error, mensajes?)` extrae el texto del formato de error del backend (`error.message`), maneja errores de conexión y errores del servidor, y ofrece mensajes genéricos si no hay un detalle legible. Puedes pasar opciones para conservar mensajes específicos de una funcionalidad:

```ts
this.errorApi.set(
  this.mensajeError.obtener(error, {
    noAutorizado: 'Tu sesión expiró. Inicia sesión de nuevo.',
    sinPermiso: 'No tienes permiso para modificar las tarifas.',
    conexion: 'No se pudo conectar con el servidor.',
    servidor: 'No se pudieron guardar los cambios. Inténtalo más tarde.',
    generico: 'No se pudo completar la solicitud.',
  }),
);
```

Todas las opciones son opcionales. Se usan `noAutorizado` para HTTP 401, `sinPermiso` para HTTP 403, `conexion` cuando no hay conexión y `servidor` para respuestas HTTP 5xx. Para los demás errores se muestra el mensaje del backend si está disponible; `generico` es el último recurso. Ajusta las rutas de importación según la ubicación del consumidor.

Este patrón es para errores de solicitudes a la API. Para validaciones locales de campos, usa `app-form-field-error`, que muestra mensajes asociados a controles reactivos.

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

### `app-toggle`

Switch accesible que implementa `ControlValueAccessor` y se enlaza a un control booleano de un formulario reactivo. Importa `AppToggleComponent` en el componente standalone que lo utilice y declara un `FormControl<boolean>`.

```ts
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { AppToggleComponent } from '../../shared/components/atoms/app-toggle/app-toggle.component';

@Component({ standalone: true, imports: [ReactiveFormsModule, AppToggleComponent] })
export class SettingsComponent {
  protected readonly form = new FormGroup({ active: new FormControl(true, { nonNullable: true }) });
}
```

```html
<form [formGroup]="form">
  <app-toggle
    id="category-active"
    label="Categoría activa"
    hint="Las categorías inactivas no aparecen en la tienda."
    formControlName="active"
  />
</form>
```

- `id` y `label` son obligatorios; `hint` es opcional y se asocia al switch con `aria-describedby`.
- El estado se expone con `role="switch"` y `aria-checked`; admite teclado como botón nativo y muestra foco visible.
- `disabled` puede deshabilitarlo desde el consumidor, y el estado deshabilitado del formulario también se respeta.
- `writeValue` interpreta booleanos y el estado numérico/string `1` que puede devolver la API.
- En el editor de categorías, el control se envía como `active` al endpoint `PATCH /api/v1/admin/categories/{id}`; las categorías nuevas continúan activas por defecto.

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
- `validationControl` recibe el control asociado al campo y muestra automáticamente el mensaje del error cuando el control está tocado.
- `submitted` permite mostrar errores tras intentar enviar el formulario sin marcar los controles como tocados; normalmente basta con `markAllAsTouched()` en el envío.
- `required`, `disabled` y `readOnly` permiten configurar el estado del campo.
- `min`, `max` y `step` se pasan como cadenas y son útiles para fechas y números.
- También se puede enlazar con `[formControl]="control"` en vez de `formControlName`.
- El formulario puede controlar el estado deshabilitado. Los mensajes de error y ayuda se asocian al campo para lectores de pantalla.

### `app-form-field-error`

Muestra el primer mensaje de validación de un control reactivo cuando el campo se ha tocado o el formulario se ha enviado.

```html
<input
  id="customer-email"
  type="email"
  [formControl]="form.controls.email"
  [attr.aria-invalid]="form.controls.email.invalid && (form.controls.email.touched || submitted())"
  aria-describedby="customer-email-error"
/>
<app-form-field-error
  id="customer-email-error"
  [control]="form.controls.email"
  label="Correo electrónico"
  [submitted]="submitted()"
/>
```

- `id`, `control` y `label` son obligatorios; vincula `id` con `aria-describedby` del campo.
- `submitted` es opcional y predeterminado a `false`. Actívalo al intentar enviar para mostrar errores aunque el campo no se haya tocado.
- Las reglas se definen en cada formulario con `Validators`; el componente presenta mensajes para `required`, `requiredTrue`, `email`, `minlength`, `maxlength`, `min`, `max` y `pattern`, además de un mensaje genérico para validadores personalizados.
- Escucha los cambios del control reactivo y se desuscribe cuando se destruye o cambia el control.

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

### `app-modal`

Modal accesible con tamaños configurables y contenido proyectado. El consumidor controla su apertura y recibe la solicitud de cierre.

```html
<app-modal
  [open]="isModalOpen()"
  title="Registrar pedido"
  size="large"
  (close)="isModalOpen.set(false)"
>
  <p>Coloca aquí el contenido del modal.</p>
</app-modal>
```

- `title` es obligatorio y se utiliza como nombre accesible del diálogo.
- `open` es opcional y predeterminado a `false`; controla la visibilidad desde el componente consumidor.
- `size` admite `small` (28rem), `medium` (42rem, predeterminado) y `large` (60rem); en pantallas estrechas ocupa casi todo el ancho disponible.
- `(close)` se emite al pulsar el botón de cerrar, pulsar Escape o hacer clic en el fondo. El consumidor debe cambiar `open` a `false`.
- El contenido entre las etiquetas del componente se proyecta dentro del modal.
- Mantén el contenido específico de cada función en un componente de esa función; el Dashboard debe controlar su apertura y cierre, no definir el formulario.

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
- Para más de siete páginas, muestra una selección compacta con puntos suspensivos; al inicio conserva visibles las páginas 1–6, como en la referencia visual.
- Si `totalPages` es `0`, no muestra el control.

### `app-table`

Contenedor visual para una tabla. Recibe los nombres de las columnas y proyecta las filas que construye el componente consumidor.

```html
<app-table [columns]="orderColumns" [withCount]="true">
  @for (order of orders(); track order.id; let rowIndex = $index) {
    <tr>
      <td>{{ rowIndex + 1 }}</td>
      <td>{{ order.reference }}</td>
      <td>{{ order.customer }}</td>
      <td>{{ order.status }}</td>
    </tr>
  }
</app-table>
```

```ts
readonly orderColumns = ['Referencia', 'Cliente', 'Estado'];
```

- `columns` es obligatorio y recibe los encabezados como una lista de textos.
- Las filas se proyectan como elementos `<tr>` desde el consumidor; ahí puedes obtener los datos de una API y recorrerlos con `@for`.
- `withCount` es opcional y predeterminado a `false`. Si es `true`, agrega el encabezado `#`; el consumidor debe incluir también una celda con el índice en cada fila.
- El componente solo presenta estilos y encabezados; no obtiene ni transforma datos.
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

## Alertas flotantes compartidas

`AppAlertService` y `AppAlertComponent` muestran notificaciones flotantes reutilizables. El componente visual está montado una sola vez en la plantilla raíz (`src/app/app.html`); cualquier componente puede solicitar una alerta sin agregar `<app-alert>` a cada pantalla. Aparece centrada en la parte superior, se cierra automáticamente después de cinco segundos y también ofrece un botón para descartarla manualmente.

El servicio está en `src/app/shared/services/app-alert.service.ts` y ofrece `success(mensaje)`, `error(mensaje)` e `info(mensaje)`. Una alerta nueva reemplaza la anterior y reinicia el temporizador.

Ejemplo desde un componente standalone:

```ts
import { Component, inject } from '@angular/core';
import { AppAlertService } from '../../shared/services/app-alert.service';

@Component({ standalone: true, templateUrl: './example.component.html' })
export class ExampleComponent {
  private readonly alerts = inject(AppAlertService);

  protected save(): void {
    // Ejecuta la operación y llama esto solo en el callback de éxito.
    this.alerts.success('Los cambios se guardaron correctamente.');
  }
}
```

Los errores se anuncian con `role="alert"`; las confirmaciones e información, con `role="status"`. Al confirmar una operación desde un modal, cierra primero el modal y luego llama a `success()` desde el componente que coordina la pantalla. La edición de categorías implementa ese flujo en `categoria-management`: el formulario y la petición PUT son responsabilidad de `categoria-edit-modal`, mientras que la pantalla actualiza la fila, cierra el modal y muestra la alerta compartida.

## Modal de creación de productos

`NuevoProductoModal` es standalone y vive en `src/app/features/admin/dashboard/components/nuevo-producto-modal/`. Su responsabilidad es mostrar y validar el formulario, consultar categorías activas, cargar imágenes y convertir los valores del formulario al contrato `ProductoCreacion`. No contiene la política HTTP: delega la creación en `ProductosService.crearProducto()`.

La pantalla consumidora controla su apertura mediante `open` y escucha `close` y `saved`:

```html
<app-nuevo-producto-modal
  [open]="productModalOpen()"
  (close)="closeProductModal()"
  (saved)="handleProductCreated($event)"
/>
```

`ProductsManagementComponent` cierra el modal y muestra la alerta global al recibir el producto creado. Los errores de API se muestran dentro del modal con `AppErrorMessageComponent`.

### Categorías e imágenes

El selector llama `CategoriasService.listarActivas()`, que consulta `GET /api/v1/categories`, por lo que solo ofrece categorías activas sin exigir el permiso administrativo `categorias.gestionar`. El usuario ve el nombre y el formulario envía el ID numérico en `category_id`; puede dejarlo vacío si el producto no pertenece a una categoría.

`app-image-upload` carga hasta cinco imágenes con el flujo de Cloudinary. El formulario muestra las vistas previas y permite elegir una como portada; las demás quedan en la galería. Cada resultado se envía como `images: [{ path, alt, primary, sort_order }]`: `path` contiene la URL HTTPS, solo la seleccionada lleva `primary: true` y `sort_order` conserva el orden de carga. El componente acepta `title`, `loadedMessage` y `emptyMessage` para adaptar sus textos a cada uso. No se requiere un cambio de esquema si el backend ya persiste la lista `images` con esos campos. La creación y el botón de cierre quedan bloqueados mientras una carga de imagen sigue en curso para no perder esas referencias.

La edición se coordina desde `ProductsManagementComponent` y vive en `components/product-edit-modal/`. El modal consulta el detalle administrativo al abrirse, envía los cambios de información con `PUT /api/v1/admin/products/{id}` y actualiza la visibilidad mediante `PATCH /api/v1/admin/products/{id}/status` (`active: true|false`). En la galería se puede cambiar la portada, subir fotos a Cloudinary y eliminar imágenes existentes; si la galería cambió, el modal envía la lista completa con una sola imagen marcada `primary: true` y el orden actualizado. El backend borra de Cloudinary las imágenes quitadas cuando ya no están referenciadas por productos, categorías ni artículos del blog. Si no se modifica la galería, el campo `images` se omite para que el backend conserve las imágenes. Las variantes se conservan al omitirse del payload. El endpoint de estado requiere el permiso `productos.editar`.

### Inventario simple y variantes

- Para `inventory_mode: "simple"`, el formulario muestra `stock_control` y `minimum_stock`, envía `stock: 0` y omite `variants`. La cantidad inicial se registra después en el ajuste de inventario.
- Para `inventory_mode: "variantes"`, se requiere al menos una variante. Cada registro captura SKU, nombre, un atributo opcional (por ejemplo `talla: "M"`), precio propio opcional y stock mínimo. El formulario envía `stock: 0`; el inventario inicial se registra después por los ajustes. En el selector público del producto se muestran solo los valores de los atributos (por ejemplo, `M · Lila`), no las claves ni un nombre duplicado de variante.
- `delivery_type` admite `fisico` o `digital`. Al elegir `digital`, el control de stock se apaga y el payload envía `stock_control: false`.
- El precio principal es obligatorio; el precio de oferta es opcional y el backend exige que sea menor al precio normal. Los valores monetarios se envían como cadenas decimales.

El payload de creación está tipado en `src/app/features/admin/dashboard/modelos/producto.models.ts`; `ProductosService` hace el `POST /api/v1/admin/products` a través de `AdministradorApiService`, que obtiene y adjunta el token CSRF. Las categorías nuevas no se crean desde este modal: primero se registran en el módulo de categorías.

## Cuadrícula de categorías de la tienda

`CategoryGridComponent` vive en `src/app/features/storefront/categories/components/category-grid/` y se puede usar como `<app-category-grid />` en páginas standalone de la tienda. Consulta las categorías activas mediante `CategoriasPublicasService`, que consume `GET /api/v1/categories` a través de `ApiService`.

El modelo `CategoriaPublica` está en `features/storefront/categories/modelos/`; la cuadrícula muestra la imagen de Cloudinary, el nombre y la descripción, y contempla estados de carga, error y lista vacía. Usa la clase global `storefront-container` para alinearse con el navbar.

## Productos destacados de la tienda

`FeaturedProductsComponent` vive en `src/app/features/storefront/components/featured-products/` y se puede importar desde cualquier página standalone del storefront. Muestra únicamente las tarjetas de producto y consulta hasta cuatro productos destacados mediante `ProductosPublicosService` y `GET /api/v1/products?featured=1&per_page=4`. Presenta los datos propios de cada producto, muestra estados de carga, error y vacío, y emite `productSelected` al pulsar “Ver producto” para que cada página decida cómo navegar.

```html
<app-featured-products (productSelected)="abrirProducto($event)" />
```

## Footer del storefront

`StorefrontFooterComponent` es un componente standalone en `src/app/features/storefront/components/storefront-footer/`. Se monta desde `StorefrontLayoutComponent`, padre de las rutas públicas definido en `storefront.routes.ts`; por eso aparece en las páginas del storefront sin importarlo en cada una y no se muestra en el panel administrativo. Los enlaces de categorías usan el fragmento `#categorias` de la portada.

## Skeleton reutilizable

`AppSkeletonComponent` está en `src/app/shared/components/atoms/app-skeleton/` y se puede importar desde cualquier componente standalone. `shape` admite `text`, `rectangle` o `circle`; `width` y `height` aceptan medidas CSS opcionales. Usa `label` para anunciar el estado de carga a lectores de pantalla sin mostrar texto visual.

```html
<app-skeleton shape="rectangle" height="8rem" label="Cargando categorías" />
<app-skeleton shape="circle" width="3rem" height="3rem" />
```

## Tarjeta de beneficios del storefront

`StorefrontBenefitCardComponent` es un componente standalone en `src/app/features/storefront/components/storefront-benefit-card/`. Recibe el nombre de icono de Lucide, el título y la descripción; no define una cuadrícula, así que puedes repetirlo y controlar la alineación desde el contenedor padre.

```html
<app-storefront-benefit-card
  icon="palette"
  title="Personalización real"
  description="Elige color, nombre y diseño: cada pieza se hace a tu medida."
/>
```

## Tarjeta de reseñas del storefront

`StorefrontReviewCardComponent` vive en `src/app/features/storefront/components/storefront-review-card/`. Es una tarjeta presentacional reutilizable que recibe `rating`, `review`, `author` y `customerType`. No consulta la API ni define una cuadrícula; el contenedor padre puede repetir y alinear las reseñas.

```html
<app-storefront-review-card
  [rating]="5"
  review="Quedé encantada con mi termo personalizado."
  author="Valentina"
  customerType="Cliente"
/>
```

## Galería de imágenes de productos

`StorefrontProductGalleryComponent` vive en `src/app/features/storefront/components/storefront-product-gallery/`. Carga hasta cuatro imágenes disponibles desde el catálogo público de productos y las presenta en una cuadrícula responsive. Incluye estados de carga, error recuperable y catálogo sin imágenes.

```html
<app-storefront-product-gallery />
```
