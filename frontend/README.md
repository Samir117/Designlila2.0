# Frontend Design Lila

Aplicación Angular 21 para la tienda pública y el panel administrativo. La API sigue en PHP y es la única capa que accede a MariaDB.

Consulta [ARCHITECTURE.md](./ARCHITECTURE.md) para la arquitectura, convenciones, tokens y catálogo completo de componentes. Las pruebas unitarias se ejecutan con `npm test`.

## Estructura

```text
frontend/
├── public/                         # Archivos estáticos copiados al build
├── src/
│   ├── app/
│   │   ├── core/                   # API, configuración y SEO singleton
│   │   ├── features/
│   │   │   ├── admin/              # Panel y acceso administrativo
│   │   │   ├── blog/               # API y páginas públicas de artículos
│   │   │   ├── catalog/            # Tipos y acceso a catálogo
│   │   │   ├── not-found/
│   │   │   └── storefront/         # Tienda, producto, contenido y checkout
│   │   ├── shared/components/      # Biblioteca visual standalone
│   │   ├── app.config.ts
│   │   └── app.routes.ts
│   ├── environments/               # API, canonical y control de indexación
│   ├── styles/
│   │   ├── _colors.scss
│   │   ├── _typography.scss
│   │   ├── _spacing.scss
│   │   ├── _radius.scss
│   │   ├── _shadows.scss
│   │   ├── _breakpoints.scss
│   │   ├── _transitions.scss
│   │   ├── _variables.scss
│   │   └── styles.scss             # Entrada global de estilos
│   └── index.html
└── deploy/browser/                 # Build estático versionado para cPanel
```

### Convenciones

- Componentes standalone agrupados por funcionalidad; rutas de tienda y administración se cargan de forma diferida.
- `core` contiene servicios singleton compartidos; las API de dominio viven junto a su funcionalidad (`features/catalog/data-access`).
- `shared/components` contiene la UI reutilizable entre funcionalidades. Los componentes exclusivos, como el menú administrativo y la navegación de la tienda, están en `features/<feature>/ui`.
- Tipado estricto, señales para el estado reactivo, imports pequeños y manejo visible de estados vacíos, carga y error.
- Las solicitudes HTTP usan el envoltorio `{ success, data }` de PHP y el mismo origen `/api/v1`; el navegador nunca se conecta a MariaDB.
- Los Design Tokens viven en `src/styles/`: los parciales Sass definen escalas y exponen Custom Properties CSS para los estilos de runtime. La paleta conserva la identidad existente: blanco, lila `#f6d7ff`, morado `#7e3399`, heading `#765fa7`, texto `#1e1e1e` y colores semánticos de estado. Los componentes nuevos deben consumir estos tokens en lugar de repetir valores literales.
- Importa componentes compartidos desde `shared/components` y los componentes específicos desde su funcionalidad. Usa `<app-button>`, `<app-badge>`, `<app-input>` y `<app-select>` para controles visuales comunes.

#### Uso de Design Tokens

Los Custom Properties se pueden consumir desde cualquier CSS:

```css
.panel {
  color: var(--color-body);
  background: var(--color-background);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-login);
}
```

Los estilos SCSS pueden importar las variables Sass y usar los breakpoints en media queries. Angular incluye `src` en las rutas de Sass:

```scss
@use 'styles/variables' as tokens;

.panel {
  padding: tokens.$space-4;
  border-radius: tokens.$radius-card;
}

@media (max-width: tokens.$breakpoint-md) {
  .panel {
    padding: tokens.$space-3;
  }
}
```

Los breakpoints se mantienen como variables Sass porque CSS Custom Properties no se pueden usar dentro de condiciones `@media`.

#### Tarjeta reutilizable

`AppCard` proyecta contenido y admite `padding` (`none`, `sm`, `md`, `lg`), `variant` (`default`, `outlined`, `soft`) y `shadow` (`none`, `sm`, `md`, `lg`). `width` y `height` se conservan para las tarjetas existentes:

```html
<app-card width="320px" height="180px">
  <h2>Resumen de pedidos</h2>
  <p>Contenido de la tarjeta.</p>
</app-card>

<app-card width="100%" height="auto">
  <!-- contenido -->
</app-card>
```

Importa `AppCard` desde `shared/components` en el componente standalone que la utilice.

#### Elemento de menú

`AppMenuItem` permite seleccionar una sección local del panel con icono y texto. No cambia la ruta; el componente padre controla el estado seleccionado y recibe la sección elegida:

```html
<app-menu-item
  section="dashboard"
  [selected]="selectedSection() === 'dashboard'"
  (select)="selectSection($event)"
  iconName="layout-dashboard"
  label="Dashboard"
/>
```

La selección usa el fondo lila claro del tema; el estado no seleccionado mantiene fondo blanco y borde lila. Al pulsarlo, el botón tiene una animación breve; esta se desactiva cuando el sistema solicita movimiento reducido. `width`, `iconSize`, `iconColor` y `textColor` se pueden personalizar. Importa `AppMenuItem` desde `features/admin/ui/menu-item/menu-item.ts`.

#### Cliente HTTP reutilizable

`ApiService` centraliza las solicitudes al backend en `core/api/api.service.ts`: aplica el prefijo `/api/v1`, incluye las credenciales de la sesión, extrae `data` del envoltorio `{ success, data }` y registra los errores. Los servicios de cada funcionalidad deben inyectarlo y conservar ahí solo la lógica de sus endpoints y tipos:

```typescript
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/api/api.service';

@Injectable({ providedIn: 'root' })
export class ExampleService {
  private readonly api = inject(ApiService);

  getItems(): Observable<Item[]> {
    return this.api.get<Item[]>('admin/items');
  }

  updateItem(id: number, draft: ItemDraft, csrfToken: string): Observable<Item> {
    return this.api.patch<Item, ItemDraft>(`admin/items/${id}`, draft, csrfToken);
  }
}
```

Admite `get`, `post`, `put`, `patch` y `delete`; las escrituras administrativas deben pasar el token CSRF obtenido por `AdminAuthService`. No dupliques `HttpClient`, el manejo del envoltorio ni el prefijo de API en servicios de dominio.

#### Button y Badge

`AppButton` es standalone, acepta `label` o contenido proyectado, `icon`, `size` (`sm`, `md`, `lg`), `variant` (`primary`, `secondary`, `danger`, `outline`, `ghost`), `disabled`, `loading`, `type` y `fullWidth`. Emite `clicked`; `loading` también comunica `aria-busy` y desactiva el botón:

```html
<app-button
  label="Nuevo producto"
  icon="plus"
  size="lg"
  variant="primary"
  (clicked)="createProduct()"
/>
<app-button variant="outline" type="button">Ver productos</app-button>
<app-button label="Guardar" type="submit" [loading]="saving()" [disabled]="saving()" fullWidth />
```

`AppBadge` usa `label`, `variant` (`success`, `warning`, `danger`, `info`, `neutral`) y `size` (`sm`, `md`, `lg`). Los badges mantienen fondo blanco y borde del color del estado:

```html
<app-badge label="Enviado" variant="info" size="sm" />
<app-badge label="Entregado" variant="success" />
```

Importa ambos desde `shared/components`.

#### Input y Select

`AppInput` admite etiqueta, placeholder, tipo, tamaño, estado requerido/deshabilitado/solo lectura, icono, error y texto de ayuda. `AppInput` y `AppSelect` implementan `ControlValueAccessor` para formularios Angular:

```html
<app-input
  label="Correo electrónico"
  type="email"
  placeholder="nombre@ejemplo.com"
  autocomplete="username"
  formControlName="email"
  [required]="true"
  [error]="emailError()"
/>

<app-select
  label="Categoría"
  formControlName="category"
  [options]="categories"
  placeholder="Elige una categoría"
  [searchable]="true"
/>

<app-select label="Estados" formControlName="statuses" [options]="statuses" [multiple]="true" />
```

```ts
readonly categories = [
  { label: 'Papelería', value: 'stationery' },
  { label: 'Decoración', value: 'decor' },
];
```

Los valores de `SelectOption` son cadenas o números; las opciones también pueden marcarse como `disabled`. Importa ambos desde `shared/components`.

#### Tabla reutilizable

`AppTable` ofrece encabezados, datos, celdas tipadas, acciones, ordenamiento, estados vacíos/cargando, diseño responsive y paginación opcional. `caption` y `columns` son obligatorios. `columns` acepta nombres de encabezado para el modo de proyección legado o definiciones `{ key, header, type, sortable, align, formatter }` para el modo de datos:

```html
<app-table
  caption="Pedidos"
  [columns]="orderColumns"
  [data]="orders"
  [actions]="orderActions"
  [sortable]="true"
  [pagination]="true"
  [pageSize]="pageSize()"
  [currentPage]="currentPage()"
  [totalItems]="orders.length"
  [loading]="loading()"
  emptyMessage="No hay pedidos."
  (actionClick)="onAction($event)"
  (sortChange)="onSort($event)"
  (pageChange)="currentPage.set($event)"
  (pageSizeChange)="pageSize.set($event)"
>
  <ng-template appTableCell="status" let-value="value">
    <app-badge [label]="formatStatus(value)" variant="info" size="sm" />
  </ng-template>
</app-table>
```

```ts
interface OrderRow {
  id: number;
  reference: string;
  status: string;
  total: number;
}

readonly orderColumns: TableColumn<OrderRow>[] = [
  { key: 'reference', header: 'Orden', sortable: true, align: 'start' },
  { key: 'status', header: 'Estado' },
  { key: 'total', header: 'Total', type: 'currency', sortable: true },
];
readonly orderActions: TableRowAction<OrderRow>[] = [
  { id: 'edit', label: 'Editar', icon: 'pencil' },
];
```

Los tipos de celda admitidos son `text`, `number`, `date`, `currency` y `boolean`; `formatter` permite una conversión específica y `appTableCell` proyecta plantillas para celdas complejas. La tabla conserva el desplazamiento horizontal en pantallas pequeñas. Cada acción acepta `id`, `label`, `icon`, `variant` y `disabled` (booleano o función por fila). `data` omitido conserva compatibilidad con el modo anterior de proyectar `<tbody>`/`<tfoot>`; usa uno u otro modo, no ambos. Inputs: `caption`, `columns`, `data`, `actions`, `loading`, `loadingMessage`, `emptyMessage`, `sortable`, `sortMode` (`client`/`server`), `trackBy`, `pagination`, `currentPage`, `pageSize` y `totalItems`. Outputs: `actionClick` (`{ actionId, row }`), `sortChange` (`{ key, direction }`), `pageChange` y `pageSizeChange`. Importa `AppTable` y `AppTableCellTemplate` desde `shared/components`.

#### Paginación

`AppPagination` acepta `currentPage`, `totalPages`, `pageSize` y `totalItems`; `pageSizeOptions` configura las opciones del selector. Emite `pageChange` (número de página) y `pageSizeChange` (tamaño numérico):

```html
<app-pagination
  [currentPage]="page()"
  [totalPages]="totalPages()"
  [pageSize]="pageSize()"
  [totalItems]="totalItems()"
  (pageChange)="page.set($event)"
  (pageSizeChange)="pageSize.set($event)"
/>
```

#### Dropdown

`AppDropdown` recibe opciones tipadas `{ label, value, icon?, disabled? }`, `placeholder`, `disabled` y `[(selected)]`; emite `selectionChange`. El menú se cierra al seleccionar, pulsar Escape o hacer clic fuera. Admite flechas arriba/abajo, Home y End:

```html
<app-dropdown
  placeholder="Acciones"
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
```

#### Loading

`AppLoading` admite `size` (`sm`, `md`, `lg`), `variant` (`spinner`, `dots`, `bar`), un `message` opcional y `aria-label`. Comunica la espera con `role="status"`, `aria-live` y `aria-busy`:

```html
<app-loading size="md" variant="dots" message="Cargando productos..." />
<app-loading size="sm" variant="bar" aria-label="Guardando cambios" />
```

#### Tooltip

`AppTooltip` proyecta el control que activa la ayuda. `text` es obligatorio; `position` admite `top`, `bottom`, `left` y `right`; `active` permite desactivarlo. Se muestra al pasar el puntero o al enfocar el contenido:

```html
<app-tooltip text="Editar el producto" position="top">
  <button type="button" aria-label="Editar"><app-icon name="pencil" /></button>
</app-tooltip>
<app-tooltip text="Ayuda desactivada" position="bottom" [active]="false">
  <button type="button">Sin tooltip</button>
</app-tooltip>
```

#### Modal reutilizable

`AppModal` aporta únicamente la capa y el contenedor. El contenido proyectado —incluidos el título, los campos y las acciones— pertenece al componente que lo utiliza. `open` permite controlarlo con `[(open)]`; `aria-label` es obligatorio para darle un nombre accesible. Se cierra con Escape, al pulsar el fondo o cuando el componente consumidor cambia `open` a `false`:

```html
<!-- En la pantalla de pedidos -->
<app-modal [(open)]="showOrderModal" aria-label="Registrar pedido">
  <h2>Registrar pedido</h2>
  <p>Pedido para {{ customerName }}</p>
  <button type="button" (click)="showOrderModal = false">Cerrar</button>
</app-modal>

<!-- En la pantalla de productos -->
<app-modal [(open)]="showProductModal" aria-label="Agregar producto">
  <h2>Agregar producto</h2>
  <p>Producto: {{ productName }}</p>
  <button type="button" (click)="showProductModal = false">Cerrar</button>
</app-modal>
```

Importa `AppModal` desde `shared/components`. El componente usa un diálogo nativo y no añade encabezado, botones ni lógica de formulario.

#### Iconos reutilizables

`AppIcon` usa la integración oficial `@lucide/angular`; no requiere CDN ni inicialización externa. Los iconos disponibles se registran en `app.config.ts` y se solicitan por nombre kebab-case:

```html
<app-icon name="search" size="sm" color="accent" />
<app-icon name="trash-2" size="md" color="danger" label="Eliminar" />
<app-icon name="plus" size="lg" color="heading" />
```

Los tamaños son `sm` (16 px), `md` (24 px), `lg` (32 px) y `xl` (40 px). Sin `label`, el icono es decorativo para lectores de pantalla; con `label`, se anuncia como imagen. Importa `AppIcon` desde `shared/components`.

#### Buscador reutilizable

`AppSearch` proporciona un campo de búsqueda accesible sin botón; al pulsar Enter, el evento `search` emite el texto recortado. `[(value)]` permite sincronizarlo con el componente que lo usa. El icono es opcional; cuando se indica, `iconPosition` acepta `start` (antes del campo) o `end` (después del campo):

```html
<app-search
  label="Buscar productos"
  placeholder="Nombre del producto"
  iconName="search"
  iconPosition="start"
  iconSize="sm"
  [(value)]="searchTerm"
  (search)="searchProducts($event)"
/>

<app-search
  label="Buscar artículos"
  [iconName]="null"
  iconPosition="end"
  (search)="searchArticles($event)"
/>
```

`iconName` puede ser cualquier nombre Lucide válido o `null` para no mostrar icono. `iconPosition` admite `start` y `end`; `iconSize` y `iconColor` reutilizan las opciones de `AppIcon`. Importa `AppSearch` desde `shared/components`.

#### Encabezado de página reutilizable

`AppPageHeader` muestra un eyebrow, un título principal y una descripción. El título es obligatorio; el eyebrow y la descripción son opcionales:

```html
<app-page-header
  eyebrow="Papelería creativa"
  title="Detalles para celebrar"
  description="Piezas personalizadas para acompañar tus momentos especiales."
/>
```

Importa `AppPageHeader` desde `shared/components` en el componente standalone que lo utilice. El componente usa un `h1` para el título principal de la página.

#### Categorías del catálogo

`CatalogApi.getCategories()` obtiene las categorías del backend. `AppCategoryGrid` es el componente de presentación reutilizable: recibe una lista de `CatalogCategory` y muestra imagen, nombre, descripción y un enlace a cada categoría. La página que lo utiliza gestiona carga, error y estado vacío:

```html
<app-category-grid [categories]="categories()" />
```

El componente está en `features/catalog/ui/category-grid`. Si una categoría no tiene imagen, conserva el espacio de la tarjeta y muestra el resto de su contenido.

## Desarrollo local

Requiere Node.js compatible con Angular 21 (Node 20.19+, 22.12+ o 24+) y npm.

```powershell
cd backend
php -S 127.0.0.1:8000 -t public public/index.php
```

En una segunda terminal, inicia Angular:

```powershell
cd frontend
npm ci
npm start
```

Abre `http://localhost:4200`. El proxy de desarrollo envía `/api/` a la API PHP local, evitando configurar CORS. Si el puerto 4200 está ocupado, usa `npm start -- --port 4300`.

Para abrir el panel local sin autenticar, usa `http://localhost:4200/admin/dashboard?mockAdmin=1`. Este acceso solo evita el guard en desarrollo local: no crea una sesión ni datos simulados. Las métricas y productos requieren la API y el acceso está deshabilitado en staging y producción.

Para probar el frontend local contra la API remota de staging en `dev.designlila.com`, no hace falta compilar ni desplegar Angular. Inicia solo el frontend con:

```powershell
npm run start:staging-api
```

Abre `http://localhost:4200`; el proxy `proxy.staging.conf.json` reenvía `/api/` a `https://dev.designlila.com`, conserva las llamadas en el mismo origen desde el navegador y valida el certificado HTTPS. El modo normal (`npm start`) sigue usando la API PHP local. La API remota comparte una base de datos: las operaciones administrativas y de escritura cambian datos del servidor; usa solo registros de prueba y no crees pedidos, cargues archivos ni hagas cambios reales sin confirmar que el entorno y los datos son seguros. No apuntes este proxy a `www.designlila.com` ni a una API de producción para pruebas con escritura.

El `.env` local del backend debe tener sus variables de conexión completadas según [backend/README.md](../backend/README.md). No compartas ni subas ese archivo.

Para generar el HTML que se sirve en el subdominio:

```powershell
npm run build                 # SSG de pruebas: noindex, no sitemap
npm run build:production      # Build indexable; solo después de aprobar contenido y SEO
```

Ambos comandos generan HTML estático bajo `frontend/deploy/browser`. Angular genera HTML por **ruta**, no un archivo HTML por cada componente: las plantillas de los componentes están en `template` dentro de archivos `.ts`; el HTML prerenderizado es un artefacto compilado. El prerender obtiene slugs de productos y categorías activas de la API configurada para ese entorno; al renderizar cada página, Angular vuelve a cargar sus datos para incluir contenido y metadatos en el HTML.

El build de pruebas es el predeterminado, emite `noindex`/`X-Robots-Tag` y no crea sitemap. El build de producción habilita `index, follow` solo en páginas que tienen contenido real y produce `robots.txt` y `sitemap.xml` a partir de los HTML indexables. Si la página principal no tiene catálogo indexable o la API falla, el build de producción se detiene. En el build de staging actual se generó `/` solamente: como la API de pruebas no tiene productos ni categorías activas, no se crearon HTML de sus rutas.

El servidor cPanel no ejecuta Node.js ni compila Angular. Antes de redesplegar cualquier cambio de frontend, ejecuta `npm run build` localmente, verifica y sube a Git los artefactos generados bajo `frontend/deploy/browser`, y después ejecuta **Update from Remote** y **Deploy HEAD Commit** en cPanel. Un push por sí solo no compila ni publica el frontend. El build estático se versiona para que cPanel sirva los archivos sin Node.js. El despliegue configurado copia el build de pruebas al document root del subdominio y no apunta al dominio principal. No publiques un build de producción hasta que autorices el cambio y revisemos las URLs y redirecciones históricas.

## SEO y hosting

- Las rutas iniciales reflejan los patrones históricos: `/product/:slug/`, `/product-category/:slug/`, `/category/:slug/` y contenido/artículos en `/:slug/`. No renombrar slugs ni publicar rutas no aprobadas mientras el mapeo SEO esté pausado.
- `SeoService` administra título, descripción, canonical absoluto en `https://www.designlila.com/`, Open Graph, Twitter Cards, robots y JSON-LD. El build de staging mantiene `noindex`; el de producción solo indexa páginas marcadas como contenido real.
- La aplicación usa rutas desde `/`, iguales a las previstas para el dominio principal; no se añade ningún prefijo temporal. Al probar luego en el subdominio, las rutas de tienda conservarán ese mismo formato.
- Node se usa localmente para compilar; el hosting H1 sirve los archivos estáticos. `.cpanel.yml` copia el build a `backend/public`, donde `.htaccess` dirige `/api/` al front controller PHP y las rutas de Angular a `index.html`.
- El despliegue cPanel apunta únicamente a `/home/designli/dev.designlila.com`. El paso de **Update from Remote** / **Deploy HEAD Commit** es manual; hacer push no despliega por sí solo. No cambiar el destino al dominio principal sin autorización expresa.
- El proyecto ya tiene configurado SSG para `/`, productos activos y categorías de producto con contenido. La cantidad de archivos HTML depende de las rutas y datos que el build haya podido prerenderizar; confirmar el inventario real en cada build. El resto de rutas —blog, páginas raíz históricas, login/admin y checkout— no se incluye en el sitemap. Las páginas de blog y contenido raíz siguen siendo marcadores hasta migrar su contenido; no se deben indexar como si fueran artículos reales.
- Los slugs de producto y categoría se obtienen del catálogo activo de la API. El inventario recibido contiene 160 URLs de producto y 30 categorías históricas, pero la API de pruebas actualmente responde con cero productos y cero categorías. Antes del lanzamiento SEO hay que migrar los productos/categorías reales, comparar todos los slugs con la matriz histórica y configurar las redirecciones 301 aprobadas en `redirecciones_seo`.
- `npm run build` es seguro para staging y mantiene `noindex`. `npm run build:production` genera metadatos indexables, `robots.txt` y sitemap de las páginas que efectivamente tienen HTML y contenido. Ese build no se despliega desde cPanel y no debe usarse en staging.

## Administración de catálogo

- La pantalla `/admin/login` vive en `src/app/features/admin/pages/login` y se registra en `admin.routes.ts`. Autentica contra la API PHP con sesión HttpOnly y CSRF; `adminAuthGuard` protege las vistas privadas y la API valida los permisos de cada operación.
- El panel del blog está en `/admin/blog`: lista y filtra artículos, guarda borradores, publica o programa y edita contenido, portada por URL/ruta, organización y SEO. El contenido es texto plano; aún no hay carga de imágenes ni editor de formato enriquecido.
- Las páginas públicas `/blog` y `/blog/:slug` consumen la API y se mantienen `noindex` hasta aprobar la revisión SEO y resolver la actualización del HTML estático/sitemap tras publicar contenido.
- En `/admin/products` se pueden crear, consultar, editar y desactivar productos; ajustar precio regular y precio de oferta, categoría, texto, imagen por URL/ruta, producto destacado y metadatos SEO. En `/admin/categories` se pueden crear, editar y desactivar categorías.
- Los cambios se guardan por API en MariaDB: cambiar datos no requiere volver a compilar ni desplegar el frontend. La web consume el catálogo activo de la API.
- El precio de oferta actual no tiene fechas de inicio/fin ni programación automática. Las imágenes se asocian mediante URL HTTPS o ruta del sitio; la carga de archivos desde el ordenador no está implementada.
- En productos con variantes se pueden gestionar nombre, SKU, atributos, precio y stock mínimo; el stock inicial y los movimientos se deben registrar por el flujo de inventario, no editando el producto.
- Desactivar es una baja lógica; no se elimina físicamente el registro. Las páginas estáticas prerenderizadas y el sitemap SEO no se regeneran por un cambio en el catálogo. **Pendiente obligatorio antes de producción/indexación:** resolver y verificar cómo actualizar HTML, metadatos, canonicales y sitemap cuando se creen, editen, cambien de precio o desactiven productos/categorías desde el panel, sin una subida manual ni redeploy frontend. Evaluar una publicación automática segura o SSR compatible con el hosting y demostrar que los cambios producen HTML rastreable actualizado. Mantener `noindex` en staging y no activar indexación hasta superar esta validación.

## Alcance actual

Esta es una base arquitectónica, no una tienda terminada. La portada, categorías y detalle consultan el catálogo de la API; el panel incluye acceso administrativo y CRUD de productos y categorías. Las páginas de artículos y contenido raíz siguen siendo marcadores. Falta integrar carrito, checkout, carga de imágenes, programación de promociones, migrar el catálogo y conciliar el inventario SEO histórico.
