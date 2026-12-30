# Frontend Design Lila

Frontend Angular 21 con componentes standalone, TypeScript estricto, SCSS y rutas diferidas. La tienda incluye catálogo, detalle de producto, carrito, checkout y blog público. El panel incluye inicio de sesión con sesión/CSRF, métricas del dashboard, gestión de productos/categorías/tarifas, descuentos y precios por cantidad, pedidos y artículos del blog. La pantalla de gestión de productos digitales sigue siendo un marcador; las validaciones integradas y los pendientes SEO están registrados en [`../CONTEXTO_PROYECTO.md`](../CONTEXTO_PROYECTO.md).

## Desarrollo

### Preparación

Abre PowerShell en la raíz del repositorio `Designlila2.0`. Requisitos: Node.js/npm compatibles con Angular 21 y PHP 8.4 para el backend.

```powershell
cd .\frontend
npm ci
```

### Ejecutar backend y frontend

Usa dos terminales abiertas al mismo tiempo.

**Terminal 1 — API PHP:**

```powershell
cd C:\Users\Samira\Desktop\DESIGNLILA\Designlila2.0
C:\xampp\php\php.exe -S 127.0.0.1:8000 -t .\backend\public .\backend\public\index.php
```

Antes de iniciar la API, configura `backend/.env` e inicia MySQL desde XAMPP. Consulta [../backend/README.md](../backend/README.md) para Composer y la configuración de la base de datos.

**Terminal 2 — Angular:**

```powershell
cd C:\Users\Samira\Desktop\DESIGNLILA\Designlila2.0\frontend
npm start
```

`npm start` inicia Angular en `http://localhost:4200/` y reenvía `/api/` a `http://127.0.0.1:8000`; el navegador nunca se conecta directamente a MariaDB. Mantén ambas terminales abiertas y detén cada proceso con `Ctrl+C`.

Para comprobar que ambos servicios están disponibles:

- Frontend: `http://localhost:4200/`
- Salud del backend: `http://127.0.0.1:8000/api/v1/health`
- Conexión de MariaDB: `http://127.0.0.1:8000/api/v1/health/database`

Swagger puede abrirse en `http://127.0.0.1:8000/docs/` y carga el contrato desde `http://127.0.0.1:8000/docs/openapi.json`. Swagger necesita Internet para cargar sus recursos desde jsDelivr.

El acceso a `/admin/dashboard` requiere una sesión válida. `/admin/login` obtiene primero el token CSRF y luego inicia sesión con la cookie HttpOnly del backend; no almacena la contraseña ni la sesión en el navegador.

## Verificación y build

```powershell
npm test -- --watch=false
npm run build
```

El build de verificación se genera en `dist/frontend/browser`, ignorado por Git. Antes de cada despliegue, incluso si solo cambió el backend, ejecuta `npm run build:deploy`; genera `deploy/browser`, que consume cPanel. Incluye en el commit los artefactos generados y no publiques si falla. El HTML no lleva un `noindex` global: staging recibe `X-Robots-Tag: noindex, nofollow` desde Apache; producción usa el dominio canónico `https://www.designlila.com`.

Configura el origen de la API antes de compilar para que las páginas estáticas que consumen datos puedan consultar el backend:

```powershell
# Verificación local con la API local:
$env:DESIGNLILA_API_ORIGIN = "http://127.0.0.1:8000"
npm run build

# Artefacto estático para staging:
$env:DESIGNLILA_API_ORIGIN = "https://dev.designlila.com"
npm run build:deploy

# Build definitivo para producción, cuando su API ya esté disponible:
$env:DESIGNLILA_API_ORIGIN = "https://www.designlila.com"
npm run build:deploy
Remove-Item Env:DESIGNLILA_API_ORIGIN
```

El dominio principal sirve el frontend desde `/home/designli/public_html` y mantiene el backend en `/home/designli/designlila-backend`, fuera del document root. Un wrapper PHP en `public_html/index.php` carga el entrypoint del backend y este sirve el shell y el 404 desde la raíz pública. `.cpanel.yml` excluye `.env*`, no elimina archivos del sitio anterior y falla si detecta `wp-config.php` en el document root. Antes del corte respalda WordPress y conserva los medios aún usados. El build final debe generarse contra la API productiva para que el prerender de `nosotros` no incorpore contenido de staging; si primero se hizo un corte con el build de staging, vuelve a compilar y desplegar después de tener la API productiva disponible. cPanel instala dependencias con PHP 8.4.

La variable se usa durante el build y, en el navegador, la aplicación consulta la API del mismo host. Productos, artículos y categorías se sirven con el shell cliente desde PHP y cargan los datos actuales de la API, así que publicarlos o editarlos no requiere reconstruir el frontend.

PHP genera `sitemap.xml` en cada solicitud a partir de productos y categorías activos y artículos publicados; `robots.txt` solo anuncia ese sitemap en `designlila.com` o `www.designlila.com`. Al activar un producto, aparece automáticamente en el sitemap y el HTML de su ruta recibe metadatos `Product` actuales desde el backend, sin rebuild. Google puede descubrirlo al volver a consultar el sitemap, pero ningún cambio de código garantiza que Google lo indexe de inmediato. El sitemap omite carrito, checkout, consulta de pedidos y administración. El contenido visual de las páginas dinámicas sigue cargándose en Angular; PHP entrega sus metadatos, canonical y datos estructurados en el HTML inicial.

Las rutas canónicas actuales son `/productos/{slug}/`, `/categorias/{slug}/` y `/blog/{slug}/`. La usuaria confirmó que las 225 URLs históricas inventariadas son reales; las rutas de producto, categoría y artículo solo redirigen si el mismo slug sigue activo/publicado. Se prepararon equivalencias estáticas para tienda, páginas, archivos de blog y testimonios; eventos y plantillas sin destino semántico reciben 404. No se inventan destinos para slugs distintos. La validación de HTTP/canonical/sitemap en el hosting sigue pendiente. Staging queda en `noindex, nofollow` por cabecera HTTP; las rutas de administración, carrito, checkout y consulta de pedidos también se excluyen de indexación.

El `.htaccess` envía las rutas de productos, categorías y artículos a PHP incluso si quedó HTML antiguo en el despliegue. PHP valida que el contenido siga publicado, entrega una respuesta 404 real si no existe y redirige las URLs antiguas de producto/categoría/artículo solo cuando su destino está disponible.

## Arquitectura

Consulta [ARCHITECTURE.md](./ARCHITECTURE.md) para conocer las responsabilidades y fases de implementación.

## Registro de pedidos manuales

En el panel, el modal de pedidos permite agregar hasta 30 artículos por pedido y combinar productos del catálogo con artículos personalizados:

- En modo **Catálogo**, escribe al menos dos caracteres para buscar por nombre o SKU. Al elegir un producto, el formulario usa su precio y tipo de entrega del catálogo. Si administra variantes, también solicita seleccionar una variante activa.
- Si no hay coincidencias, puedes pasar el texto buscado a **Personalizado**. Completa nombre, precio unitario, cantidad y tipo de entrega. Este artículo queda asociado solo al pedido: no crea un producto en el catálogo ni descuenta inventario.
- Los datos de envío aparecen si al menos una línea es física. Si todas son digitales, se omiten del envío al API.
- El formulario envía `POST /api/v1/admin/orders` con CSRF. El servidor calcula el total y registra el pedido como pendiente de pago; por eso solo se solicita el método de pago previsto y una referencia opcional, no un monto.
- Las fechas de agendamiento y entrega programada se envían como `scheduled_date` y `scheduled_delivery_date`. No representan la fecha real de entrega.

La búsqueda requiere permiso `productos.ver`; registrar requiere `pedidos.gestionar`. La API local debe estar activa según las instrucciones de desarrollo de este README.

## Descuentos por cantidad

En **Descuentos por cantidad**, busca un producto y configura un porcentaje (0,01–99,99 %) y un mínimo de 2–99 unidades. Al alcanzar el mínimo, el descuento se aplica a todas las unidades de esa opción y se acumula sobre el precio vigente. En productos con variantes, el mínimo se cuenta por cada variante por separado. La regla funciona con productos físicos y digitales, se valida de nuevo en el backend al crear pedidos y se refleja en el detalle, el carrito y el checkout. Las reglas se guardan en la base de datos y no requieren un build nuevo; antes de desplegar la API hay que aplicar la migración pendiente descrita en [`../backend/README.md`](../backend/README.md).

### Precios por cantidad

En **Precios por cantidad**, selecciona un producto y define rangos consecutivos con su precio unitario; por ejemplo, 1–11 unidades a $4.000, 12–99 a $2.500 y desde 100 a $2.200. Cada rango se aplica a todas las unidades que califican. En productos con variantes, cada opción cuenta por separado: 6 unidades de talla S y 6 de talla M no alcanzan juntas el tramo de 12. El máximo es 999 unidades por producto/variante.

El primer tramo comienza en 1 y el último se deja sin límite superior. El precio se muestra en el detalle del producto y se actualiza al cambiar la cantidad; el carrito y el pedido aplican el precio de acuerdo con la cantidad acumulada de la misma variante. Los descuentos porcentuales y los precios por tramo no pueden coexistir en un producto: elimina manualmente la regla anterior en su módulo antes de guardar otra. La API valida de nuevo el precio al crear el pedido. Para habilitarlo en una base de datos, primero revisa y aplica, con respaldo y autorización, la migración pendiente indicada en [`../backend/README.md`](../backend/README.md); no se ejecuta automáticamente.

## Crear productos con variantes

Al elegir **Producto con variantes**, el formulario permite generar combinaciones de atributos en vez de registrar cada variante desde cero. De forma inicial aparecen **Material** y **Talla**; agrega o elimina atributos según el producto y escribe sus opciones separadas por comas, punto y coma o saltos de línea. Por ejemplo, 5 materiales y 10 tallas producen 50 variantes.

**Agregar combinaciones** calcula el producto cartesiano de las opciones, crea un SKU derivado del SKU del producto (`BOL-001-001`, `BOL-001-002`, etc.) y asigna como nombre los valores de sus atributos. Las combinaciones ya presentes no se repiten; cada nueva fila se puede ajustar individualmente antes de guardar, incluido su SKU, nombre, precio, stock y atributos. La API admite hasta 100 variantes por producto; el formulario valida ese límite antes de enviar. El stock generado inicia en cero.

Al editar un producto con variantes, el mismo generador aparece encima de la lista de variantes. Sus atributos y opciones se precargan a partir de las variantes activas; puedes ampliar o cambiar las opciones y agregar las combinaciones faltantes. Las variantes existentes conservan su identificador y stock, mientras que las nuevas reciben SKU derivados del SKU del producto e inician con stock cero.

Al editar un producto, **Visibilidad y SEO** presenta el título meta y la descripción meta devueltos por el detalle administrativo. Al guardar, ambos campos se incluyen en la actualización con el resto de los datos.

## Paleta y componentes reutilizables

Los colores de marca están centralizados en [`src/styles/tokens/_colors.scss`](./src/styles/tokens/_colors.scss) como variables CSS disponibles globalmente:

| Token                          | Color     |
| ------------------------------ | --------- |
| `--palette-lilac-light`        | `#F6D7FF` |
| `--palette-purple`             | `#7E3399` |
| `--palette-purple-light`       | `#765FA7` |
| `--palette-neutral`            | `#1E1E1E` |
| `--palette-background-neutral` | `#F5F5F5` |
| `--palette-item`               | `#5E8576` |

Úsalos en SCSS con `var(--palette-purple)`. Los tokens semánticos existentes, como `--color-brand-purple` y `--color-canvas`, apuntan a esta paleta para conservar compatibilidad.

La tipografía global se configura en [`src/styles/tokens/_layout.scss`](./src/styles/tokens/_layout.scss). Imprima está incluida localmente en `public/fonts/` y se aplica al texto general y a los títulos.

Los componentes standalone globales están en `src/app/shared/components/`, separados por nivel Atomic Design:

- Átomos: `app-button` (sólido, contorno y suave), `app-icon` (iconos Lucide), `app-skeleton` (marcador de carga configurable), `app-badge` (neutral, marca e item), `app-toggle`, `app-input`, `app-textarea` y `app-select`.
- Moléculas: `app-navigation-item`, `app-card`, `app-pagination`, `app-filter-chips` y `app-alert` para notificaciones flotantes compartidas.
- Organismos: `app-page-header`, con eyebrow, título, descripción y un slot opcional para acciones.

Consulta la [guía de componentes](./COMPONENTS.md) para ver las APIs y ejemplos de uso de cada componente, incluidos formularios reactivos, paginación, filtros, alertas flotantes y el manejo reutilizable de errores de API. `app-card` proyecta contenido y admite dimensiones y layouts configurables; los controles de formulario implementan `ControlValueAccessor`; y `app-input` admite `type="date"` y atributos `min`, `max` y `step`.

Los iconos de Lucide se cargan bajo demanda desde jsDelivr; el navegador necesita conexión a Internet para mostrarlos.

### Migas de pan y SEO

El componente standalone `app-migajas-de-pan`, en `src/app/shared/components/molecules/migajas-de-pan/`, muestra una navegación accesible con rutas internas de Angular y puede generar el marcado estructurado `BreadcrumbList` de Schema.org. Pasa las migas en orden desde la página de inicio hasta la página actual; la última se presenta como texto actual y puede omitir `url`.

```html
<app-migajas-de-pan [migajas]="migajas" [origenSitio]="origenCanonico" />
```

`origenSitio` debe ser el origen HTTPS canónico (por ejemplo, `https://www.ejemplo.com`, sin ruta ni barra final). El JSON-LD se omite si falta un origen válido o si una miga apunta a otro dominio. No fijes el dominio de staging como canónico; staging recibe `X-Robots-Tag: noindex, nofollow` y la producción usa `https://www.designlila.com/`.

## Carga de imágenes administrativas

El componente standalone `app-image-upload` está en `src/app/features/admin/dashboard/components/image-upload/` y se puede reutilizar en formularios de productos, categorías y blog. Emite las imágenes subidas mediante `imagesUploaded`; cada resultado incluye una URL HTTPS de Cloudinary para guardar como referencia en el contenido. También emite `uploadingChange` (`true` al iniciar y `false` al terminar) para que el formulario pueda bloquear el envío durante la carga. Permite configurar un máximo total o dejarlo sin límite; cada solicitud se divide en grupos de hasta 5 imágenes y 25 MiB. Se aceptan JPG/PNG/WebP, con 10 MiB por archivo. Los productos no tienen un máximo total de imágenes. El navegador envía las imágenes al endpoint administrativo del backend; la API las valida y las almacena en Cloudinary. El catálogo y el blog guardan solo la URL y cargan los bytes directamente desde Cloudinary, nunca desde la base de datos.

Las tarjetas y el detalle de producto solicitan imágenes Cloudinary con formato y calidad automáticos (`f_auto,q_auto`) y tamaños responsivos; las imágenes fuera de Cloudinary conservan su URL original. Las tarjetas se cargan de forma diferida y el detalle prioriza su imagen principal. Mientras se consulta el catálogo o el detalle, se muestran esqueletos visuales en lugar de mensajes de carga; en la página de detalle, el skeleton de la imagen principal permanece hasta que la imagen termina de cargar y reaparece al cambiar de foto.

La carga necesita una sesión administrativa, CSRF y al menos uno de los permisos de categorías, productos, blog o `configuracion.gestionar`. Configura `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` y opcionalmente `CLOUDINARY_FOLDER` en el `.env` privado del backend; instala el SDK con Composer allí. Nunca pongas el API Secret en Angular. Para el backend, PHP debe permitir `upload_max_filesize=10M`, `post_max_size=26M` y `max_file_uploads=5`; la configuración completa está en `backend/README.md`.

En el formulario de categorías, primero selecciona una imagen; al terminar la carga, el componente conserva su URL de Cloudinary en el formulario. Al crear la categoría, Angular envía esa URL en el campo `image` a `POST /api/v1/admin/categories`. La API guarda solo la referencia en `categorias.imagen`, y las consultas públicas del catálogo devuelven esa URL para que el navegador cargue la imagen desde Cloudinary.

En **Gestionar Categorías**, selecciona opcionalmente una categoría principal para crear una subcategoría. La tienda reutiliza `app-category-grid` para mostrar las subcategorías dentro de la categoría principal; al entrar a cada subcategoría se muestran sus productos. El catálogo de productos que ya estuviera asociado directamente a una categoría principal se conserva y sigue apareciendo allí: crear subcategorías no cambia ni reasigna productos existentes. La jerarquía se limita a un nivel.

La sección **Banner del inicio** del panel usa estos mismos componentes para guardar la imagen, el texto alternativo y el contenido de temporada en `configuracion`. Se recomienda una imagen de **1365 x 512 px** (relación 2,67:1); las demás proporciones se recortan para cubrir el banner sin dejar franjas. Desactiva **Mostrar texto y botones** para publicar solo la imagen. Los cambios se consultan desde la API pública y no requieren un nuevo build.
