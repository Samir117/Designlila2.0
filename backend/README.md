# Design Lila API

API REST para la tienda y su panel administrativo. Está implementada para PHP 8.4 y MariaDB 10.11 y utiliza PDO. No ejecuta migraciones automáticamente; los cambios de esquema se entregan como SQL para revisión y aplicación explícita.

## Requisitos y configuración

- PHP 8.4 con `pdo_mysql`, `mbstring`, `fileinfo` y `zip`.
- Composer para instalar PHPMailer (correo SMTP) y el SDK oficial de Cloudinary para PHP (imágenes).
- Acceso a la base de datos MariaDB existente.
- Document root del sitio apuntando a `backend/public`; conserva `.env` y `storage` fuera de la raíz pública.

Para desarrollo local con MySQL de XAMPP, configura `backend/.env` con `DB_HOST=localhost`, `DB_PORT=3306`, `DB_NAME=designli_database`, `DB_USER=root` y `DB_PASSWORD=` (vacío, valor predeterminado de XAMPP). Si definiste una contraseña para `root`, colócala en `DB_PASSWORD`. La configuración local también debe tener `SESSION_COOKIE_SECURE=false` para que las sesiones funcionen por HTTP. `backend/.env.example` contiene únicamente nombres de variables y valores vacíos o de ejemplo; no guardes credenciales allí. `.env` está excluido de Git y el despliegue lo omite para conservar la configuración privada del servidor. Mantén `SESSION_COOKIE_SECURE=true` y credenciales propias en producción HTTPS.

**Antes de publicar:** se retiraron del estado actual de Git archivos que habían contenido credenciales. Quitarlos del último árbol no los elimina del historial Git: revoca y rota esas credenciales con sus proveedores antes de desplegar, y no vuelvas a agregarlas al repositorio.

```text
APP_DEBUG=false
APP_TIMEZONE=America/Bogota
APP_SETUP_TOKEN=
SESSION_COOKIE_SECURE=false
APP_BASE_URL=https://example.com
DOWNLOAD_TOKEN_SECRET=

MAIL_HOST=
MAIL_PORT=587
MAIL_USERNAME=
MAIL_PASSWORD=
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS=
MAIL_FROM_NAME=Design Lila
MAIL_ADMIN_ADDRESS=
MAIL_LOGO_URL=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_FOLDER=design-lila

DB_HOST=localhost
DB_PORT=3306
DB_NAME=designli_database
DB_USER=root
DB_PASSWORD=
DB_CHARSET=utf8mb4
```

No agregues `.env`, archivos de clientes, credenciales ni el volcado SQL a Git. Ejecuta `composer install --no-dev` desde `backend`; el despliegue cPanel también instala las dependencias. El `DOWNLOAD_TOKEN_SECRET` debe tener al menos 32 caracteres aleatorios y mantenerse estable para poder reenviar enlaces ya emitidos; cambiarlo no invalida los enlaces enviados, pero impedirá reconstruirlos para un reenvío. Configura SMTP y los secretos directamente en el `.env` del servidor, nunca en el repositorio ni en el chat. La tienda/API deben usar HTTPS para que los enlaces de descarga solo viajen cifrados.

`APP_TIMEZONE` define la zona horaria usada por PHP al programar publicaciones y otros eventos. Para Design Lila se recomienda `America/Bogota`. Antes de desplegar, confirma que la zona horaria de la sesión MySQL/MariaDB también coincide; una diferencia entre PHP y la base de datos puede adelantar o retrasar la publicación programada.

### Configurar Cloudinary para imágenes

1. Crea una cuenta en Cloudinary y copia **Cloud name**, **API Key** y **API Secret** desde el Dashboard de la cuenta.
2. En `backend/.env`, asigna esos valores a `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET`. Define opcionalmente `CLOUDINARY_FOLDER` (por defecto `design-lila`) para elegir la carpeta de activos.
3. Instala las dependencias desde `backend` con `composer install` en desarrollo o `composer install --no-dev` en producción/despliegue. El despliegue debe ejecutar Composer para instalar el SDK.
4. No copies las credenciales al frontend, a `environment.ts`, al HTML ni al repositorio. `.env` está excluido de Git. En producción, configura los secretos en el `.env` privado del servidor y rota el API Secret si se expone.

La carga está disponible cuando las tres credenciales son válidas. Sin configuración, el endpoint responde 503 y explica que falta completar Cloudinary. El backend verifica MIME, dimensiones (máximo 50 megapíxeles), formatos JPEG/PNG/WebP y límites de 10 MiB por imagen, cinco imágenes y 25 MiB por solicitud antes de enviar el archivo a Cloudinary. El SDK requiere que PHP pueda realizar solicitudes HTTPS salientes.

## Iniciar la API local en Windows

Inicia MySQL desde el Panel de Control de XAMPP. El backend debe ejecutarse con PHP 8.4, instalado en esta máquina en `C:\Users\Samira\AppData\Local\Programs\PHP\8.4\php.exe`. En PowerShell comprueba esa ruta con:

```powershell
& 'C:\Users\Samira\AppData\Local\Programs\PHP\8.4\php.exe' -v
```

Luego abre PowerShell en la raíz del repositorio `Designlila2.0`.

Desde la raíz del repositorio `Designlila2.0`, instala las dependencias:

```powershell
cd .\backend
composer install
```

Mantén `backend/.env` configurado como se indica arriba. Desde la carpeta `backend`, comprueba PHP y la base de datos:

```powershell
& 'C:\Users\Samira\AppData\Local\Programs\PHP\8.4\php.exe' -v
& 'C:\Users\Samira\AppData\Local\Programs\PHP\8.4\php.exe' .\scripts\test-connection.php
```

La prueba debe terminar con `CONNECTION_OK`.

Después inicia el servidor PHP. Desde la raíz del repositorio `Designlila2.0`, ejecuta:

```powershell
& 'C:\Users\Samira\AppData\Local\Programs\PHP\8.4\php.exe' -S 127.0.0.1:8000 -t .\backend\public .\backend\public\index.php
```

Si ya estás dentro de la carpeta `backend`, usa las rutas relativas a esa carpeta:

```powershell
& 'C:\Users\Samira\AppData\Local\Programs\PHP\8.4\php.exe' -S 127.0.0.1:8000 -t .\public .\public\index.php
```

`public/index.php` actúa como router para las rutas `/api/v1`. Mantén abierta la terminal mientras uses la API y presiona `Ctrl+C` para detenerla. Estos comandos inician PHP, pero no inician MySQL ni Apache.

El backend requiere PHP 8.4 o superior (`composer.json`). Usa el ejecutable indicado arriba para instalar dependencias, ejecutar scripts e iniciar el servidor.

Comprueba el servidor en `http://127.0.0.1:8000/api/v1/health` y la conexión a la base de datos en `http://127.0.0.1:8000/api/v1/health/database`.

En desarrollo local, `public/index.php` sirve directamente `backend/public/docs/index.html` en `/docs/` y el contrato `backend/public/docs/openapi.json` en `/docs/openapi.json`. Las demás rutas continúan pasando por el router de la API.

Prueba local de conexión:

```powershell
& 'C:\Users\Samira\AppData\Local\Programs\PHP\8.4\php.exe' .\scripts\test-connection.php
```

Endpoints básicos:

```text
GET http://127.0.0.1:8000/api/v1/health
GET http://127.0.0.1:8000/api/v1/health/database
```

El segundo ejecuta `SELECT 1`; responde 200 si PDO se conecta y 503 si falla, sin enviar detalles de conexión al cliente.

## Inicialización del primer administrador

1. Genera un token aleatorio de al menos 32 caracteres, por ejemplo con `php -r "echo bin2hex(random_bytes(32)), PHP_EOL;"`, y guárdalo temporalmente en `APP_SETUP_TOKEN` del `.env`.
2. Comprueba que las filas iniciales incluyan el rol `Superadministrador`.
3. Solicita primero `GET /api/v1/auth/csrf` y conserva la cookie de sesión y el token CSRF.
4. Envía `POST /api/v1/auth/setup` con el token y los datos del administrador:

   ```json
   {
     "setup_token": "TOKEN_TEMPORAL",
     "name": "Administradora",
     "email": "admin@example.com",
     "password": "una-clave-larga-de-al-menos-12"
   }
   ```

5. Elimina `APP_SETUP_TOKEN` del `.env` inmediatamente después. El endpoint de configuración deja de estar disponible si el token no está configurado o ya existe una cuenta.

## Contrato HTTP

Todas las respuestas JSON siguen este formato:

```json
{ "success": true, "data": {} }
```

Los errores usan `success: false` y `error.message`; algunas respuestas incluyen `error.details`. Los conflictos por valores duplicados identifican en `error.message` el campo o combinación de campos que ya existe. Se usan códigos HTTP como 401 (sesión), 403 (CSRF/permisos), 404, 409 (conflicto de estado o datos), 422 (validación) y 503 (servicio temporalmente no disponible). Los montos se envían y devuelven como cadenas decimales para evitar errores de precisión.

La tienda y el API deben compartir origen en producción. Las sesiones administrativas usan cookie `HttpOnly`, `SameSite=Strict` y Secure en HTTPS; no se habilita CORS abierto.

### Swagger UI y contrato OpenAPI

La documentación interactiva está en `backend/public/docs/` y usa el contrato versionado `backend/public/docs/openapi.json`. Con el document root del sitio apuntando a `backend/public`, abre `/docs/`; el JSON de OpenAPI también queda disponible en `/docs/openapi.json`. Swagger UI se carga desde jsDelivr, por lo que el navegador necesita acceso a Internet para mostrar la interfaz.

Cada respuesta exitosa de las operaciones JSON documenta ahora el esquema de `data` con sus campos y tipos. En Swagger UI, abre una operación, despliega **Responses** y expande el código 200 o 201; el esquema indica el objeto o lista devueltos. Las descargas documentan sus tipos binarios. `GET /api/v1/media/images/{filename}` está marcado obsoleto: las nuevas imágenes se entregan desde las URLs HTTPS de Cloudinary que devuelve el endpoint de carga.

El contrato cubre los endpoints de salud, autenticación, tienda pública y administración. Para probar operaciones administrativas desde Swagger UI, inicia sesión en el mismo origen, conserva la cookie de sesión y autoriza el esquema `csrfToken` con un token reciente obtenido de `/api/v1/auth/csrf` o de la respuesta del login. Cada operación indica el permiso administrativo requerido. La página lleva `noindex` y no se debe usar para publicar documentación SEO.

### Sesión administrativa y CSRF

1. `GET /api/v1/auth/csrf` crea una sesión y devuelve `{ "token": "..." }`.
2. Enviar ese token en `X-CSRF-Token` al iniciar sesión y en cada solicitud administrativa `POST`, `PUT`, `PATCH` o `DELETE`. Mantener la cookie de sesión en las solicitudes (`credentials: 'include'` en `fetch`).
3. `POST /api/v1/auth/login` devuelve el usuario y un token CSRF nuevo; reemplaza el token anterior.
4. `GET /api/v1/auth/me` devuelve usuario y permisos. `POST /api/v1/auth/logout` requiere CSRF y cierra la sesión.

No se requiere CSRF para solicitudes de lectura (`GET`). El usuario obtiene acceso a cada módulo por los permisos existentes en las tablas de roles/permisos.

## Endpoints públicos

| Método y ruta                           | Uso                                                              |
| --------------------------------------- | ---------------------------------------------------------------- |
| `GET /api/v1/config`                    | Datos públicos de tienda                                         |
| `GET /api/v1/shipping-rates`            | Destinos y tarifas de envío activas                              |
| `GET /api/v1/categories`                | Categorías activas                                               |
| `GET /api/v1/products`                  | Catálogo paginado                                                |
| `GET /api/v1/products/{slug}`           | Detalle, imágenes, variantes, disponibilidad y descuento por cantidad |
| `GET /api/v1/blog`                      | Artículos publicados y programados cuya fecha ya llegó           |
| `GET /api/v1/blog/{slug}`               | Detalle de un artículo público                                   |
| `POST /api/v1/orders/checkout`          | Crear pedido de invitado y reportar su comprobante               |
| `GET /api/v1/orders/{reference}/status` | Consultar públicamente el estado del pedido usando su referencia |
| `POST /api/v1/payments/report`          | Reportar pago y adjuntar comprobante                             |
| `GET /api/v1/digital-downloads/{token}` | Descargar un archivo digital con acceso autorizado               |

El catálogo admite `page`, `per_page` (máximo 100), `category` (slug), `search`, `featured=1` y `sort` (`newest`, `name`, `price_asc`, `price_desc`). La respuesta paginada contiene `items` y `pagination`. `in_stock` es un indicador booleano numérico; no revela las unidades disponibles.
Los registros de catálogo se devuelven con los nombres de columna existentes en español (`nombre`, `precio`, `categoria_id`, `tipo_entrega`, etc.); los campos agregados incluyen `categoria`, `in_stock` e `imagen`. Los detalles incluyen `images` y `variants`; `atributos` de cada variante se serializa como objeto JSON.
Los productos incluyen `descuento_cantidad`, que es `null` si no tienen una regla activa o un objeto con `porcentaje` y `cantidad_minima`. La regla se configura desde el panel y no requiere redesplegar el frontend.

### Checkout

El servidor vuelve a consultar precio, estado y disponibilidad; nunca confía en precios enviados por el navegador. `shipping` es obligatorio si el carrito contiene al menos un producto físico; los pedidos solo digitales no requieren dirección, registro de envío ni tarifa. Los carritos mixtos sí requieren envío. El catálogo DIVIPOLA contiene 1.103 municipios oficiales. Las tarifas fijas son Puerto Colombia ($17.000), Barranquilla ($13.000), Galapa ($15.000) y Soledad ($10.000). Los demás municipios permiten crear el pedido con `envio_por_cotizar = 1`; `costo_envio` queda en cero y no se suma al total. El administrador los muestra como “Por cotizar”; la tarifa posterior se coordina manualmente.
Usa `GET /api/v1/shipping-rates` para listar los municipios por departamento. `rate_type` distingue `fixed` de `carrier_quote`; los destinos sin tarifa fija tienen `shipping_cost: null`. `POST /api/v1/orders/checkout` valida el municipio en el catálogo y calcula la tarifa fija en el servidor. Los pedidos físicos y mixtos guardan el costo en `costo_envio`; los pedidos digitales conservan costo cero.
Aunque `impuesto_porcentaje` se entrega en la configuración pública y puede administrarse, actualmente no se suma al total: el esquema existente no conserva la tasa aplicada al pedido. Mantén ese valor en `0` hasta acordar la regla fiscal y cómo guardar su snapshot.

### Consulta pública del pedido

`GET /api/v1/orders/{reference}/status` permite consultar el estado sin iniciar sesión, usando solo la referencia devuelta al crear la compra. La referencia aleatoria funciona como credencial: compártela únicamente con el cliente. La respuesta se limita a `reference`, `status` y `payment_status`; no incluye nombre, correo, dirección, productos ni monto. Responde 404 si la referencia no existe.

Ejemplo de respuesta:

```json
{
  "success": true,
  "data": {
    "reference": "DL0123456789ABCDEF1234",
    "status": "pendiente_pago",
    "payment_status": "reportado"
  }
}
```

`payment_status` será `null` si todavía no existe un registro de pago. Si ya se envió un comprobante, normalmente será `reportado` hasta que el administrador lo apruebe o rechace.

`POST /api/v1/orders/checkout` recibe `multipart/form-data`: el campo `order` contiene el JSON del pedido, `method` indica el medio de pago, `transaction_reference` es opcional y `receipt` contiene el comprobante. La operación crea el pedido y reporta el pago en una transacción; si falla la carga del comprobante, no crea el pedido.

Ejemplo del JSON que va dentro del campo `order`:

```json
{
  "customer": {
    "name": "Ana",
    "last_name": "Pérez",
    "email": "ana@example.com",
    "phone": "3001234567",
    "document": "123456"
  },
  "shipping": {
    "recipient": "Ana Pérez",
    "address": "Calle 10 # 20-30",
    "complement": "Apto 2",
    "city": "Bogotá",
    "department": "Cundinamarca",
    "postal_code": "110111",
    "country": "Colombia"
  },
  "items": [
    { "product_id": 12, "quantity": 1 },
    { "product_id": 24, "variant_id": 31, "quantity": 2 }
  ]
}
```

Los artículos del catálogo deben tener entre 1 y 999 unidades por producto/variante (máximo 30 líneas); las líneas personalizadas de pedidos manuales conservan el máximo de 99 unidades. La respuesta contiene referencia, `requires_shipping`, desglose y total calculados por el servidor. El pedido guarda instantáneas de nombres, SKU, precio, variante y tipo de entrega. El stock físico **no se descuenta al crear el pedido**; se valida otra vez y se descuenta transaccionalmente al aprobar el pago. Los productos digitales no consultan ni modifican inventario. No se reserva stock entre esos dos momentos.
El subtotal del pedido conserva los precios unitarios vigentes antes de los descuentos porcentuales; si hay precios por tramo, el `unit_price` de cada línea ya contiene el precio del tramo. `discount` registra el ahorro porcentual y el total resta ese valor antes de sumar el envío. El servidor relee las reglas dentro de la transacción y calcula el importe, sin confiar en el navegador. El mínimo se evalúa para cada variante por separado; al alcanzarlo, el porcentaje se aplica a todas las unidades de esa variante. Si la variante tiene precio propio, se usa ese precio; de lo contrario, la base es el precio de oferta vigente o el precio normal. La regla puede configurarse para productos físicos o digitales.
Para una compra solo digital, omite la propiedad `shipping`; para un carrito mixto incluye los datos completos de envío.

### Descuentos por cantidad

La migración `backend/database/migrations/20261219_create_product_quantity_discounts.sql` crea una regla por producto en `producto_descuentos_cantidad`. La usuaria confirmó que aplicó manualmente todas las migraciones en la base productiva; no se verificó directamente el esquema y no se debe volver a ejecutar allí. Para otra base, respalda primero, ejecuta el preflight y confirma que `productos` use InnoDB y que `productos.id` sea `BIGINT UNSIGNED`; aplica únicamente las migraciones que falten. La API consulta la tabla al listar el catálogo y al calcular pedidos.

El panel usa `GET /api/v1/admin/quantity-discounts` para buscar productos (incluye físicos/digitales y activos/inactivos). Con `discounted_only=1`, el endpoint devuelve paginados únicamente los productos que ya tienen una regla, para alimentar la tabla administrativa. `PUT /api/v1/admin/products/{id}/quantity-discount` guarda `percentage` (0,01–99,99) y `minimum_quantity` (2–99); `DELETE` en esa misma ruta quita la regla. Todas requieren sesión, `productos.editar` y CSRF en las escrituras. No se agrega un permiso nuevo ni se cambia el proceso de despliegue; los cambios se consultan desde la API.

### Precios por cantidad

El módulo **Precios por cantidad** configura un precio unitario fijo para cada rango, por ejemplo 1–11 unidades a $4.000, 12–99 a $2.500 y desde 100 a $2.200. Al alcanzar un tramo, ese precio se aplica a todas las unidades de la misma opción de producto. Las unidades de variantes diferentes no se suman. La cantidad máxima por producto/variante es 999.

Los precios por tramo y los descuentos porcentuales son reglas distintas y no pueden coexistir en el mismo producto. Antes de crear una regla, elimina manualmente la regla activa del otro módulo. El panel muestra el conflicto y la API también rechaza la operación con HTTP 409; los precios se vuelven a calcular en el servidor al crear el pedido.

La migración `backend/database/migrations/20261228_create_product_quantity_prices.sql` crea `producto_precios_cantidad`. La usuaria confirmó que aplicó manualmente todas las migraciones en la base productiva; no se verificó directamente el esquema y no se debe volver a ejecutar allí. Para otra base, respalda primero, revisa el preflight y confirma que `productos` use InnoDB y que `productos.id` sea `BIGINT UNSIGNED`; aplica únicamente las migraciones que falten. No se ejecuta automáticamente.

El panel usa `GET /api/v1/admin/quantity-price-tiers` para buscar productos; con `tiered_only=1` devuelve solo productos que ya tienen tramos. `PUT /api/v1/admin/products/{id}/quantity-price-tiers` recibe `tiers`, una lista de entre 1 y 100 rangos consecutivos desde 1, con `quantity_from`, `quantity_to` y `unit_price`. Cada `quantity_to` puede llegar hasta 999; solo el último rango se deja en `null` para cubrir las cantidades siguientes. `DELETE` en la misma ruta elimina los tramos del producto. Todas requieren sesión y `productos.editar`; las escrituras también requieren CSRF. El contrato de catálogo devuelve `precio_por_cantidad`, cuyos campos son `cantidad_desde`, `cantidad_hasta` (`null` para el tramo abierto) y `precio_unitario`.

### Reporte de pago

`POST /api/v1/payments/report` recibe `multipart/form-data`: `order_reference`, `email`, `method`, opcional `transaction_reference` y archivo `receipt`. El comprobante debe ser PDF, JPEG, PNG o WebP de hasta 5 MB. El archivo se guarda en Cloudinary como recurso `authenticated`; la base de datos conserva solo la referencia del recurso, nunca sus bytes ni una URL pública. `GET /api/v1/admin/payments/{id}/receipt` requiere `pagos.validar` y transmite el comprobante desde el backend, sin exponer la firma privada de Cloudinary.

Los comprobantes existentes en `backend/storage/payment-proofs/` siguen disponibles: el endpoint reconoce sus referencias anteriores mientras se migran o limpian esos archivos.

## Endpoints administrativos

Todos requieren sesión y permiso correspondiente. Las operaciones que cambian datos requieren también `X-CSRF-Token`.

| Método y ruta                                                                                                                                                  | Permiso / función                                                                                                                                                              |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /api/v1/admin/categories`, `POST /api/v1/admin/categories`, `PUT/PATCH /api/v1/admin/categories/{id}`                                                | `categorias.gestionar`                                                                                                                                                         |
| `GET /api/v1/admin/products`, `GET /api/v1/admin/products/{id}`                                                                                                | `productos.ver`                                                                                                                                                                |
| `GET /api/v1/admin/quantity-discounts`                                                                                                                          | `productos.editar`; búsqueda de productos y reglas de descuento                                                                                                               |
| `GET /api/v1/admin/quantity-price-tiers`                                                                                                                        | `productos.editar`; búsqueda de productos y precios por cantidad                                                                                                             |
| `POST /api/v1/admin/products`                                                                                                                                  | `productos.crear`                                                                                                                                                              |
| `PUT /api/v1/admin/products/{id}`                                                                                                                              | `productos.editar`                                                                                                                                                             |
| `PUT/DELETE /api/v1/admin/products/{id}/quantity-discount`                                                                                                      | `productos.editar`; configurar o quitar descuento por cantidad                                                                                                                |
| `PUT/DELETE /api/v1/admin/products/{id}/quantity-price-tiers`                                                                                                   | `productos.editar`; configurar o quitar precios por cantidad                                                                                                                 |
| `PATCH /api/v1/admin/products/{id}/status`                                                                                                                     | `productos.editar`                                                                                                                                                             |
| `DELETE /api/v1/admin/products/{id}`                                                                                                                           | `productos.eliminar`                                                                                                                                                           |
| `GET /api/v1/admin/products/{id}/digital-files`                                                                                                                | `productos.ver`                                                                                                                                                                |
| `POST /api/v1/admin/products/{id}/digital-files`, `PATCH /api/v1/admin/products/{id}/digital-files/{fileId}`                                                   | `productos.editar`                                                                                                                                                             |
| `POST /api/v1/admin/media/images`                                                                                                                               | `categorias.gestionar`, `productos.crear`, `productos.editar`, `blog.gestionar` o `configuracion.gestionar`; hasta 5 JPG/PNG/WebP (10 MiB por archivo, 25 MiB combinados) |
| `GET /api/v1/admin/blog`, `GET /api/v1/admin/blog/{id}`                                                                                                        | `blog.gestionar`                                                                                                                                                               |
| `POST /api/v1/admin/blog`, `PUT /api/v1/admin/blog/{id}`, `DELETE /api/v1/admin/blog/{id}`                                                                     | `blog.gestionar`                                                                                                                                                               |
| `GET /api/v1/admin/orders`, `GET /api/v1/admin/orders/{id}`                                                                                                    | `pedidos.ver`                                                                                                                                                                  |
| `POST /api/v1/admin/orders`                                                                                                                                    | `pedidos.gestionar`; registrar pedido manual                                                                                                                                   |
| `POST /api/v1/admin/orders/{id}/status`                                                                                                                        | `pedidos.gestionar`                                                                                                                                                            |
| `POST /api/v1/admin/orders/{id}/digital-delivery/resend`                                                                                                       | `pedidos.gestionar`                                                                                                                                                            |
| `GET /api/v1/admin/payments`, `POST /api/v1/admin/payments/{id}/approve`, `POST /api/v1/admin/payments/{id}/reject`, `GET /api/v1/admin/payments/{id}/receipt` | `pagos.validar`                                                                                                                                                                |
| `GET /api/v1/admin/shipments`, `PATCH /api/v1/admin/orders/{id}/shipping`                                                                                      | `envios.gestionar`                                                                                                                                                             |
| `GET /api/v1/admin/customers`                                                                                                                                  | `clientes.ver`                                                                                                                                                                 |
| `GET /api/v1/admin/inventory`, `GET /api/v1/admin/inventory/movements`                                                                                         | `inventario.gestionar`                                                                                                                                                         |
| `POST /api/v1/admin/inventory/adjustments`                                                                                                                     | `inventario.ajustar`                                                                                                                                                           |
| `GET /api/v1/admin/settings`, `PUT /api/v1/admin/settings`                                                                                                     | `configuracion.gestionar`; incluye el banner de inicio guardado como `home_banner`                                                                                           |
| `GET /api/v1/admin/shipping-rates`, `POST /api/v1/admin/shipping-rates`                                                                                        | Listar y crear tarifas de envío; `configuracion.gestionar`                                                                                                                     |
| `PUT /api/v1/admin/shipping-rates/{id}`, `PATCH /api/v1/admin/shipping-rates/{id}`                                                                            | Actualizar datos o cambiar el estado de una tarifa; `configuracion.gestionar`                                                                                                 |
| `GET /api/v1/admin/metrics`                                                                                                                                    | Devuelve pedidos, pagos aprobados, clientes y conteos de productos: `total_products`, `physical_products`, `digital_products` (incluyen activos e inactivos) y `active_products`; `metricas.ver` |
| `GET /api/v1/admin/metrics/top-products`                                                                                                                       | Devuelve `product_name`, `units_sold` y `total_sold` para los cinco productos con más unidades vendidas; excluye pedidos no pagados, cancelados o reembolsados; `metricas.ver` |
| `GET /api/v1/admin/metrics/sales?period=day|week|month&from=YYYY-MM-DD&to=YYYY-MM-DD`                                                                         | Agrupa por fecha de aprobación; `items` incluye `bucket_start`, `sales_count`, `approved_payments_count` y `approved_total`. Semana inicia lunes; requiere `metricas.ver` |
| `GET /api/v1/admin/metrics/payment-methods?from=YYYY-MM-DD&to=YYYY-MM-DD`                                                                                      | Agrupa pagos aprobados por método y fecha de aprobación; `items` incluye `method`, `sales_count`, `approved_payments_count` y `approved_total`; requiere `metricas.ver` |
| `GET /api/v1/admin/roles`, `GET /api/v1/admin/users`, `POST /api/v1/admin/users`, `PUT /api/v1/admin/users/{id}`                                               | `usuarios.gestionar`                                                                                                                                                           |

La usuaria confirmó que aplicó manualmente todas las migraciones productivas, incluida `database/migrations/20261211_add_payment_approval_timestamp.sql`; no se verificó directamente la base. Para nuevas bases, revisa el esquema antes de aplicar migraciones faltantes. Esta migración guarda `fecha_aprobacion` al aprobar pagos nuevos y recupera la fecha histórica desde `pagos.updated_at`.

Los listados paginados aceptan `page` y `per_page` (máximo 100); pedidos, pagos y envíos también aceptan `status`, y los listados de productos/clientes/inventario admiten búsqueda según el módulo.

### Imágenes reutilizables

`POST /api/v1/admin/media/images` recibe `multipart/form-data` con uno o más campos `files[]`. Requiere sesión administrativa, token CSRF y uno de los permisos de categorías, productos, blog o `configuracion.gestionar`. Acepta JPG, PNG y WebP, hasta 5 archivos y 25 MiB combinados, con un máximo de 10 MiB por archivo y 50 megapíxeles por imagen. El backend comprueba el contenido real y sube cada archivo al folder configurado en Cloudinary. La respuesta conserva el contrato `{name, url, mime_type, size_bytes, width, height}`, donde `url` es la URL HTTPS de entrega de Cloudinary. El frontend guarda esa referencia en el campo de imagen correspondiente; la base de datos solo conserva URL y texto alternativo, nunca bytes. El navegador carga la imagen directamente desde Cloudinary.

El límite de 5 imágenes y 25 MiB aplica a cada solicitud, no al total de fotos de un producto. El formulario de productos divide las selecciones grandes en varias solicitudes; los productos no tienen un límite total de imágenes.

No se requiere una tabla nueva ni migración. Los campos de categoría, producto y blog ya almacenan referencias de imagen; sus validaciones admiten URLs HTTPS de `res.cloudinary.com` (además de rutas relativas del sitio para recursos locales existentes). El endpoint histórico `GET /api/v1/media/images/{filename}` ya no almacena ni sirve imágenes locales. Configura PHP con `upload_max_filesize=10M`, `post_max_size=26M` y `max_file_uploads=5`; los límites de aplicación siguen siendo obligatorios.

### Banner editable del inicio

El panel permite cambiar la imagen de temporada y el contenido del banner. `PUT /api/v1/admin/settings` guarda la clave `home_banner` en la tabla `configuracion`; `GET /api/v1/config` expone esa clave al inicio público. `show_content=false` oculta título, descripción y botones para mostrar solo la imagen. Se reutiliza la tabla existente, no requiere migración y los cambios se reflejan desde la API sin volver a compilar ni desplegar el frontend.

### Pedidos manuales

`POST /api/v1/admin/orders` registra una venta realizada fuera de la tienda. Requiere `customer`, `items` y `payment.method`; `payment.transaction_reference` es opcional. Las líneas del catálogo mantienen el precio y stock autoritativos del catálogo. También admite líneas con `type: "custom"` con nombre, SKU opcional, precio unitario indicado por el administrador, cantidad y tipo de entrega. Las líneas personalizadas no descuentan inventario. Para pedidos con artículos físicos —del catálogo o personalizados— exige `shipping`. Si encuentra una tarifa fija, la aplica; de lo contrario, crea el pedido con `shipping_quote_pending: true` y costo cero. A diferencia del checkout público, el registro administrativo también permite destinos escritos manualmente que no estén en DIVIPOLA, por lo que el personal debe confirmar la dirección y cotizar el envío. Los pedidos manuales se crean con las fechas de agendamiento y entrega vacías. Al reportar el comprobante, el backend registra la fecha de agendamiento. Después, un administrador con `pedidos.gestionar` puede definir o quitar la fecha programada de entrega mediante `PATCH /api/v1/admin/orders/{id}/schedule`. La entrega programada debe ser igual o posterior al agendamiento. La fecha real de entrega se registra por separado en el envío cuando el estado cambia a `entregado`.

El pedido queda en `pendiente_pago` y guarda `origen = manual`, el usuario que lo registró y un pago `pendiente` con el método indicado. `GET /api/v1/admin/orders` y `GET /api/v1/admin/orders/{id}` devuelven `scheduled_date` y `scheduled_delivery_date`; ambos son `null` si no se programaron fechas. La fecha real de entrega continúa registrándose por separado en el envío cuando el estado cambia a `entregado`. Los endpoints también incluyen los datos guardados de cada línea, el origen, el nombre de quien lo registró y el método de pago. Si se adjunta posteriormente el comprobante desde `POST /api/v1/payments/report`, se actualiza ese pago pendiente; un administrador también puede aprobarlo o rechazarlo desde los endpoints administrativos de pagos. El inventario de productos del catálogo y los accesos de descarga se procesan al aprobar el pago. Los artículos digitales personalizados no generan enlaces de descarga y requieren entrega manual; la respuesta de aprobación los informa en `manual_digital_items`. No requiere una migración nueva para los artículos personalizados: `detalle_pedido.producto_id` y `variante_id` permiten `NULL`, como confirma el esquema de `designli_database`.

Ejemplo de `POST /api/v1/admin/orders`:

```json
{
  "customer": {
    "name": "Ana",
    "last_name": "Pérez",
    "email": "ana@example.com",
    "phone": "3001234567",
    "document": "123456"
  },
  "scheduled_date": "2026-12-15",
  "scheduled_delivery_date": "2026-12-20",
  "shipping": {
    "recipient": "Ana Pérez",
    "address": "Calle 10 # 20-30",
    "city": "Bogotá",
    "department": "Cundinamarca"
  },
  "items": [
    { "product_id": 12, "quantity": 1 },
    {
      "type": "custom",
      "name": "Agenda personalizada",
      "sku": "MAN-AGENDA-01",
      "unit_price": "65000.00",
      "quantity": 1,
      "delivery_type": "fisico"
    },
    {
      "type": "custom",
      "name": "Diseño digital personalizado",
      "unit_price": "25000.00",
      "quantity": 1,
      "delivery_type": "digital"
    }
  ],
  "payment": {
    "method": "Transferencia",
    "transaction_reference": "TRX-123"
  }
}
```

Las líneas existentes del catálogo usan `product_id`, `variant_id` opcional y `quantity`; `type` se omite o puede ser `"catalog"`. Las líneas personalizadas requieren `type: "custom"`, `name`, `unit_price` (cadena decimal con hasta dos posiciones), `quantity` y `delivery_type` (`"fisico"` o `"digital"`); `sku` es opcional. Las líneas físicas requieren la dirección de envío. Las líneas digitales personalizadas se cobran con el pedido, pero la entrega del archivo debe hacerse manualmente por fuera del flujo de descargas.

### Blog

El panel permite guardar borradores, publicar artículos y programar su publicación. El editor guarda el cuerpo como texto plano y la portada como URL HTTPS o ruta del sitio; no carga archivos ni almacena HTML enriquecido. Los artículos programados se vuelven públicos al alcanzar `publicado_at`, sin requerir un proceso cron.

La migración `backend/database/migrations/20261126_create_blog.sql` ya se aplicó en `designli_database` y su postflight confirmó `articulos_blog`, la relación con `usuarios` y el permiso `blog.gestionar` para `Superadministrador` y `Administrador`. **No vuelvas a ejecutarla en esa base.** Para inicializar otra base, compara primero el esquema, respáldala y ejecuta el script una vez; sus referencias apuntan explícitamente a `designli_database`, así que cambia ese nombre si el nuevo entorno usa otro esquema.

El cuerpo de `POST /api/v1/admin/blog` y `PUT /api/v1/admin/blog/{id}` usa `title`, `slug`, `excerpt`, `content`, `category`, `tags` (lista de textos), `cover_image`, `cover_image_alt`, `meta_title`, `meta_description`, `status` (`borrador`, `publicado` o `programado`) y `published_at` en formato `YYYY-MM-DDTHH:mm` para programación. El título y el slug son obligatorios; publicar requiere contenido; el slug debe ser único.

Las rutas públicas `/blog` y `/blog/{slug}` usan los datos publicados de la API. Para cada solicitud de artículo, PHP inserta en el HTML inicial el título, la descripción, el canonical, Open Graph y `BlogPosting` actuales; publicar o editar un artículo no requiere recompilar. `sitemap.xml` se genera desde la base de datos en cada solicitud e incluye los artículos publicados y programados cuya fecha ya llegó.

### Productos y pedidos digitales

La migración `backend/database/migrations/20261202_add_digital_products_and_order_downloads.sql` ya se aplicó en `designli_database` y el postflight confirmó sus tablas, columnas, nulabilidad y claves foráneas. **No vuelvas a ejecutarla en esa base.** `tipo_entrega` es independiente de `inventory_mode`; cada línea conserva su tipo. Los pedidos digitales no necesitan dirección ni registro de envío; los carritos mixtos sí. El inventario se descuenta solo para líneas físicas al aprobar el pago. Los accesos se conceden por archivo y línea, no por unidad, y permiten cinco descargas en 30 días. Se admiten archivos compartidos por producto y archivos específicos de variante.

Para inicializar otra base:

1. Haz un respaldo de la base de pruebas.
2. Ejecuta solo `backend/database/preflight/20261202_check_blog_and_digital_schema.sql`. El dump compartido muestra que las tablas referenciadas usan InnoDB y que sus IDs son `BIGINT UNSIGNED`; la migración propuesta ya alinea las nuevas FK con ese tipo. Confirma que el servidor conserve esos motores, tipos y columnas antes de aplicar cambios.
3. Si cualquier nombre, tipo o motor difiere, detente y ajusta la migración; no ejecutes el resto a ciegas.
4. Cambia las referencias explícitas de `designli_database` en el preflight y la migración al nombre del nuevo esquema, ejecuta el script una sola vez y comprueba las consultas postflight.

#### Productos y archivos

El CRUD de productos acepta `delivery_type` (`fisico` o `digital`), independiente de `inventory_mode` (`simple` o `variantes`). Si `delivery_type` es `digital`, `stock_control` debe ser `false`; el panel de inventario excluye esos productos y el endpoint de ajustes los rechaza. Los productos antiguos conservan `fisico` por defecto. El tipo de entrega no se puede cambiar después de que el producto aparezca en un pedido.

El detalle administrativo de un producto digital incluye `digital_files`. También se pueden listar en `GET /api/v1/admin/products/{id}/digital-files`. Para subir un archivo, envía `multipart/form-data` a `POST /api/v1/admin/products/{id}/digital-files` con el campo `file`; opcionalmente incluye `variant_id` para asociarlo a una variante. Los archivos compartidos se guardan sin `variant_id`. Solo se aceptan PDF y ZIP hasta 25 MiB; el ZIP se inspecciona para rechazar ejecutables, scripts y archivos comprimidos anidados. En el servidor habilita `ext-zip` y permite cargas de al menos 25 MiB (`upload_max_filesize=26M`, `post_max_size=27M`). Cada archivo otorga cinco descargas durante 30 días. Los archivos se guardan en `backend/storage/digital-products`, fuera de `public`; la API nunca devuelve su ruta privada.

`PATCH /api/v1/admin/products/{id}/digital-files/{fileId}` recibe `{"active": false}` para dejar de ofrecer un archivo a nuevas compras. La desactivación no elimina el archivo ni interrumpe accesos ya concedidos.

#### Entrega y acceso

Al aprobar un pago, el backend concede accesos dentro de la misma transacción del pago y envía automáticamente los enlaces por SMTP. El enlace contiene un token HMAC que se valida contra el hash guardado; no se almacena el token en claro. Mantén `DOWNLOAD_TOKEN_SECRET` estable. Configura `APP_BASE_URL` como el origen HTTPS del sitio, y completa `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_ENCRYPTION` (`tls` o `ssl`), `MAIL_FROM_ADDRESS` y `MAIL_FROM_NAME` en el `.env` del servidor.

Si el pago queda aprobado pero falla el SMTP, la API responde 502 con `payment_status: "aprobado"` y el endpoint de reenvío en `error.details`; el error no revierte el pago. `POST /api/v1/admin/orders/{id}/digital-delivery/resend` permite reintentar sin restablecer el contador ni cambiar la vigencia. `GET /api/v1/digital-downloads/{token}` exige pago aprobado, pedido no cancelado/reembolsado, acceso vigente, archivo intacto y descargas disponibles; registra los eventos en `pedido_descargas_eventos` y transmite el archivo como adjunto.

Cancelar o reembolsar revoca los accesos. Al marcar un pedido como `reembolsado`, el operador debe haber realizado primero el reembolso por el medio de pago utilizado; el backend registra el estado, no ejecuta la transacción financiera. El stock físico se restaura automáticamente si el reembolso ocurre antes del despacho. Después del despacho, el stock se ajusta manualmente cuando la devolución haya sido recibida. Los reembolsos aparecen como `estado: "reembolsado"` en pagos.

### Gestión de productos e inventario

#### Cómo escribir un `slug`

El `slug` es el identificador legible que aparece en la URL pública del recurso. Debe ser único dentro de su tipo y conviene conservarlo después de publicar el recurso para no cambiar sus enlaces. Escríbelo en minúsculas, sin tildes, espacios ni signos de puntuación; usa guiones para separar palabras. Ejemplos:

| Recurso | Nombre o título | `slug` |
| --- | --- | --- |
| Categoría | Serie | `serie` |
| Categoría | Serie Navidad | `serie-navidad` |
| Producto | Blusa Lila | `blusa-lila` |
| Artículo del blog | Nueva colección de verano | `nueva-coleccion-de-verano` |

En categorías se envía en `slug`, en productos también en `slug` y en artículos del blog en `slug`. Por ejemplo, una categoría con slug `serie` se puede usar como filtro del catálogo con `?category=serie`; un producto y un artículo se consultan con sus respectivas rutas `/{slug}`. Revisa la referencia OpenAPI (`backend/public/docs/openapi.json`) para los límites de longitud y los contratos completos.

Las categorías aceptan `name`, `slug`, `parent_id`, `description`, `image`, `meta_title`, `meta_description` y `order`. `parent_id` es opcional; al enviarlo debe referirse a una categoría principal activa. Se admite un solo nivel de subcategorías. La tienda muestra las subcategorías al entrar a la categoría principal y conserva el catálogo de productos asociados directamente a esa categoría; al entrar a una subcategoría muestra los productos asociados a ella. Crear subcategorías no cambia las relaciones existentes en `producto_categoria`. Para cambiar el estado usa `PATCH /api/v1/admin/categories/{id}` con `{"active": true}` para activar o `{"active": false}` para desactivar. El `PUT` de edición conserva el estado actual y las categorías nuevas se crean activas.

Las imágenes de productos, categorías y portadas de blog se cargan con `POST /api/v1/admin/media/images` como `multipart/form-data`, enviando uno o más campos `files[]`. Requiere sesión administrativa, token CSRF y permiso de gestión del módulo. Acepta JPEG, PNG y WebP, con un máximo de 10 MiB por archivo y 25 MiB por solicitud; el backend valida el contenido y las dimensiones y las almacena en Cloudinary. La respuesta incluye la URL HTTPS que se guarda en el producto, categoría o artículo. Configura `upload_max_filesize=10M`, `post_max_size=26M` y `max_file_uploads=5` en el PHP que atiende las solicitudes.

Los productos aceptan `category_id`, `sku`, `name`, `slug`, `description`, `short_description`, `price`, `sale_price`, `stock_control`, `stock`, `weight`, `meta_title`, `meta_description`, `featured`, `inventory_mode` y `delivery_type`. `stock` representa las unidades disponibles y puede cambiarse al crear o editar productos simples; cada variante acepta su propio `stock`. `minimum_stock` ya no se usa y se guarda en cero. Montos (`price`, `sale_price`) deben ser cadenas decimales. `inventory_mode` admite `simple` o `variantes` y no se cambia después de crear el producto; `delivery_type` admite `fisico` o `digital`. Para un producto digital envía `stock_control: false`. Para editar variantes se envía la lista `variants`, por ejemplo:

```json
{
  "sku": "CAMISA-01",
  "name": "Camisa",
  "slug": "camisa",
  "price": "50000.00",
  "inventory_mode": "variantes",
  "variants": [
    {
      "sku": "CAMISA-01-M",
      "name": "Talla M",
      "attributes": { "talla": "M", "color": "azul" },
      "price": null,
      "stock": 2
    }
  ],
  "images": [
    {
      "path": "/assets/camisa.jpg",
      "alt": "Camisa azul",
      "primary": true,
      "order": 0
    }
  ]
}
```

Al actualizar, las propiedades omitidas conservan su valor. Si se envía `images` o `variants`, esa lista reemplaza el conjunto actual; variantes omitidas se desactivan en vez de borrarse para preservar referencias históricas.

El CRUD de productos guarda el stock inicial y los cambios posteriores junto con los demás datos. Cada cambio de cantidad registra el usuario y los valores anterior/nuevo en `movimientos_inventario`. El endpoint de ajustes de inventario sigue disponible para ajustes desde la pantalla de inventario.

### Tarifas de envío por ciudad

La usuaria confirmó que aplicó en `designli_database` las migraciones `20261202_create_city_shipping_rates.sql` y `20261215_configure_divipola_shipping_and_quote_state.sql`. La segunda carga los 1.103 municipios del DANE, agrega `municipios_colombia` y el indicador `pedidos.envio_por_cotizar`, deja activas las cuatro tarifas acordadas y desactiva las demás tarifas previas. No vuelvas a ejecutarla después de administrar tarifas adicionales sin revisar primero su efecto. Para inicializar otra base, aplica primero la migración de tarifas y luego la de DIVIPOLA.

La API empareja municipio y departamento para distinguir nombres repetidos. En el checkout público, un destino del catálogo sin tarifa fija queda pendiente de cotización y se permite crear el pedido sin agregar envío al total; una ciudad o departamento ajenos al catálogo se rechazan con HTTP 422. Los productos digitales no tienen tarifa adicional. En pedidos mixtos solo se aplica el envío físico. No elimines la antigua clave `configuracion.costo_envio_base` si existe: el checkout ya no la utiliza.

Para activar o desactivar una tarifa, usa `PATCH /api/v1/admin/shipping-rates/{id}` con `{ "active": true }` o `{ "active": false }`. `PUT` solo actualiza ciudad, departamento y costo, y conserva el estado actual.

Los usuarios administrativos se crean con `POST /api/v1/admin/users` y `{ "name": "...", "email": "...", "password": "...", "role_ids": [1] }`. La contraseña debe tener entre 12 y 200 caracteres. `PUT /api/v1/admin/users/{id}` acepta los mismos campos, excepto que `password` puede omitirse para conservarla; `active` permite habilitar o deshabilitar la cuenta. No se permite editar la cuenta propia desde este módulo.

### Pedidos, pagos y envíos

- Transiciones de pedido: `POST /api/v1/admin/orders/{id}/status` con `{ "status": "...", "comment": "..." }`. Los pedidos del sitio conservan sus transiciones secuenciales; los pedidos manuales pueden saltar estados después de aprobar el pago. La aprobación establece `pago_confirmado` y descuenta inventario dentro de su transacción; cancelar o reembolsar conserva sus validaciones y efectos de inventario. Las transiciones inválidas responden 409.
- Aprobar/rechazar pago: `POST /api/v1/admin/payments/{id}/approve` o `/reject`, opcionalmente con `{ "comment": "..." }`.
- Al aprobar, el servidor valida y descuenta el stock físico dentro de una transacción; si no hay existencias suficientes o faltan archivos digitales activos, no confirma el pago ni aplica movimientos parciales. La aprobación devuelve `digital_delivery: "sent"` o `"not_applicable"`.
- Si el correo falla después de confirmar el pago, responde 502 con el pago ya aprobado y una ruta de reintento en `error.details`; no vuelvas a aprobar el mismo reporte.
- Marca un pedido como `reembolsado` solo después de completar el reembolso externo. Antes del despacho, el stock físico se restaura automáticamente; después, la devolución se registra con el endpoint de ajuste de inventario cuando el producto regrese.
- `GET /api/v1/admin/orders/{id}` incluye `digital_downloads` con nombre de archivo, expiración, contador y estado del acceso; nunca devuelve tokens ni rutas privadas.
- Envío: `PATCH /api/v1/admin/orders/{id}/shipping` con `status` (`en_preparacion`, `listo_para_envio`, `enviado`, `entregado`) y opcionalmente `carrier`, `tracking_number` y `observations`. El estado del pedido y sus fechas de envío se actualizan juntos.

## Despliegue en cPanel

`.cpanel.yml` prepara el destino confirmado por la usuaria: frontend en `/home/designli/public_html` y backend fuera del document root en `/home/designli/designlila-backend`. El wrapper `public_html/index.php` carga el entrypoint PHP externo; este lee el shell Angular y el 404 desde `public_html`, mientras que `.env`, `vendor`, `src` y el resto del backend permanecen fuera del directorio público. La copia excluye `.env*` y conserva el archivo privado existente. El build se genera localmente en `frontend/deploy/browser` y se versiona para que cPanel no necesite Node.js. Clona el repositorio en una ruta fuera del document root, por ejemplo `/home/designli/repositories/Designlila2.0`.

1. Antes del corte, respalda WordPress, su base de datos, archivos y `.htaccess`; conserva o migra las imágenes y descargas que sigan siendo necesarias. La tarea de cPanel falla intencionalmente si encuentra archivos núcleo de WordPress (`wp-config.php`, `wp-admin`, `wp-includes`, plugins o temas), no borra archivos del sitio anterior y permite conservar `wp-content/uploads` si aún se necesita. No despliegues hasta completar el respaldo y retirar de forma controlada el código anterior del document root.
2. Crea `/home/designli/designlila-backend/` si aún no existe y, antes de desplegar, crea allí `.env` con las credenciales productivas, secretos y configuración SMTP. Manténlo privado, fuera de `public_html`; `.cpanel.yml` exige que exista y no lo copia ni lo reemplaza. La usuaria confirmó que las migraciones de producción ya se aplicaron manualmente; no vuelvas a ejecutarlas durante el despliegue.
3. Genera el artefacto Angular desde `frontend` con `npm run build:deploy` y verifica `deploy/browser/index.csr.html`, `.htaccess` y las rutas prerenderizadas. Para staging usa `$env:DESIGNLILA_API_ORIGIN='https://dev.designlila.com'`. El build definitivo debe prerenderizar con `https://www.designlila.com` cuando el backend productivo ya esté disponible, pues `nosotros` consulta artículos al prerenderizar. Si el primer corte se hizo con un build de staging, vuelve a compilar y desplegar para actualizar esa página estática con datos de producción.
4. Haz commit/push del código y del artefacto solo cuando esté aprobado. En cPanel ejecuta **Update from Remote** y luego **Deploy HEAD Commit**. El backend requiere PHP `^8.3`; Composer se ejecuta con `/usr/local/bin/ea-php84`. El despliegue no se ha ejecutado ni validado en el hosting.
5. Comprueba en `https://www.designlila.com/` la página principal, `/admin/login`, `/api/v1/health`, `/api/v1/health/database`, `/robots.txt`, `/sitemap.xml`, `/docs/`, productos y categorías. Verifica también las 301/404 del inventario, canonicales, JSON-LD, HTTPS y redirección apex → `www`.

El push no despliega por sí solo; cPanel inicia la publicación. No hay que borrar el document root de forma automática: el respaldo, la conservación de medios y el retiro controlado de WordPress son prerrequisitos del corte.

## SEO, indexación y migración de URLs

- `sitemap.xml` se calcula en cada solicitud con productos y categorías activos y artículos publicados; activar un producto nuevo lo añade automáticamente, sin recompilar. Esto permite que los buscadores lo descubran al volver a consultar el sitemap, pero no garantiza indexación inmediata ni aprobación de Google.
- El backend añade al HTML inicial de producto, categoría y artículo el título, descripción, canonical, Open Graph y datos estructurados calculados con los datos públicos actuales. Angular actualiza los mismos metadatos al cargar la página.
- `robots.txt` anuncia el sitemap canónico solo en `designlila.com` y `www.designlila.com`. Staging conserva `noindex, nofollow` mediante una cabecera HTTP; carrito, checkout, consulta de pedidos y administración también quedan excluidos de indexación.
- Las rutas canónicas de Angular son `/productos/{slug}/`, `/categorias/{slug}/` y `/blog/{slug}/`. Las rutas históricas `/product/{slug}/`, `/product-category/{slug}/` y `/{slug}/` se redirigen solo si el recurso está activo/publicado y conserva el mismo slug. La matriz histórica fue confirmada por la usuaria; se asignaron destinos equivalentes para páginas estáticas, archivos de blog/tienda y testimonios. Las URLs de eventos y plantillas sin equivalente reciben 404; no se inventan equivalencias para slugs distintos.
- El sitemap dinámico incluye automáticamente productos/categorías activos y artículos publicados; esto facilita el descubrimiento, pero no garantiza indexación inmediata. La matriz ya no es provisional como fuente de URLs. Antes de considerar cerrada la migración, falta validar en el hosting los destinos por slug, todas las respuestas 301/404, canonicales y el sitemap. Los metadatos individuales históricos de Yoast no fueron suministrados.
- La base de datos no contiene una tabla `redirecciones_seo`; no crearla ni usarla sin una decisión de arquitectura. No incluyas `.env`, credenciales, tokens ni accesos a Search Console en Git o documentación.

Para comprobar el renderizado de metadatos y el formato del sitemap sin conectar a la base de datos, ejecuta `php scripts/test-seo-rendering.php` desde `backend`.
