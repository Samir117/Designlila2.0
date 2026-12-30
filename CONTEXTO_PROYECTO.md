# Design Lila — Contexto del proyecto

## Objetivo

Migrar completamente la tienda Design Lila desde WordPress a una aplicación propia, eliminando la dependencia de WordPress.

## Stack tecnológico

- Frontend: Angular 21.
- Backend: PHP 8.4.
- Acceso a datos: PDO.
- Base de datos: MariaDB 10.11.
- Hosting final: cPanel compartido de Latinoamérica Hosting.
- Entorno de desarrollo: Windows + Visual Studio Code.

## Arquitectura

- Angular para la tienda pública.
- Angular para el panel administrativo.
- API REST centralizada en PHP.
- MariaDB como almacenamiento.
- Comunicación mediante HTTPS y JSON.
- El frontend nunca se conecta directamente a MariaDB.
- Código del frontend en `frontend/`, organizado en `core/`, `features/` y `shared/components/`; mantiene HTML, TypeScript y SCSS separados, y compila a archivos estáticos para cPanel.
- El hosting entrega los archivos compilados; no se presupone Node.js persistente en el plan H1.
- El documento `frontend/README.md` describe comandos, módulos, despliegue y restricciones SEO.
- Desarrollo actual local: Angular usa rutas desde `/`, como en el dominio principal, y el proxy local `/api/` apunta a la API PHP; no se agrega un prefijo de pruebas a las rutas.
- El build normal de Angular se genera en `frontend/dist/frontend/browser` y se ignora en Git. Solo al preparar un despliegue se ejecuta `npm run build:deploy`, que genera `frontend/deploy/browser` para cPanel. `.cpanel.yml` despliega backend y frontend solamente a `dev.designlila.com`; no publicar en el dominio principal sin autorización expresa.
- Regla de redespliegue frontend: cPanel no tiene Node.js y no compila Angular. Antes de desplegar cambios de frontend, ejecutar `npm run build:deploy` localmente, versionar/subir los artefactos actualizados de `frontend/deploy/browser` y luego ejecutar **Update from Remote** y **Deploy HEAD Commit** en cPanel. El push por sí solo no actualiza la web.
- Para desarrollo rápido se puede iniciar Angular local y usar `npm run start:staging-api`, cuyo proxy reenvía `/api/` a `https://dev.designlila.com`; no necesita build ni configurar CORS. El modo `npm start` conserva el proxy hacia la API local. No usar la API de producción para pruebas con escritura: los cambios afectarían datos reales.
- Angular prerenderiza las rutas estáticas configuradas (por ejemplo, Nosotros y Contacto); PHP atiende productos, categorías y artículos dinámicos con un shell Angular y metadatos, canonical y JSON-LD renderizados en el HTML inicial desde la base de datos. cPanel sirve archivos estáticos/PHP y no requiere Node persistente. `sitemap.xml` se genera en cada solicitud con productos/categorías activos y artículos publicados: activar un producto lo incorpora sin recompilar. Esto facilita que los buscadores lo descubran al volver a rastrear el sitemap, pero no garantiza indexación inmediata. Staging recibe `X-Robots-Tag: noindex, nofollow`; producción no debe heredar esa cabecera.
- El panel Angular implementa login con sesión/CSRF y CRUD administrativo para productos simples y con variantes, precios de oferta y categorías, usando los endpoints existentes de la API. Los cambios de catálogo se guardan en MariaDB sin redesplegar el frontend. La sección de configuración permite editar el banner de inicio, incluso mostrar solo la imagen, sin un nuevo build.
- El panel incluye un módulo local de descuentos por cantidad con reglas por producto para artículos físicos y digitales. El descuento se suma al precio vigente y se aplica a todas las unidades al alcanzar el mínimo; en productos con variantes, el umbral cuenta cada variante por separado. La regla se muestra en catálogo/detalle/carrito/checkout y el backend vuelve a calcularla al crear pedidos. La usuaria confirmó que aplicó manualmente en producción todas las migraciones, incluida `20261219_create_product_quantity_discounts.sql`; no se verificó directamente la base productiva y no se debe volver a ejecutar allí.
- El panel incluye gestión de tarifas de envío por ciudad y departamento. El catálogo DIVIPOLA contiene los 1.103 municipios oficiales; Puerto Colombia, Barranquilla, Galapa y Soledad tienen tarifa fija. Los demás destinos pueden crear pedidos con el envío marcado como pendiente de cotización y fuera del total.
- El módulo Blog incluye panel Angular, API PHP y páginas públicas. La migración `backend/database/migrations/20261126_create_blog.sql` ya se aplicó en `designli_database`; el postflight confirmó la tabla, la FK del autor y el permiso para los roles administrativos. El editor permite crear/editar artículos, filtrarlos y paginarlos, publicar o programar, y configurar título/descripción SEO, slug, etiquetas y texto alternativo de portada. El contenido se conserva como texto plano. La portada sí se carga con `app-image-upload` y se guarda como URL de Cloudinary.
- El panel permite cargar imágenes JPG, PNG y WebP originales (sin recomprimir), hasta 10 MiB por archivo y 25 MiB por solicitud. Las selecciones grandes se dividen en solicitudes; los productos no tienen un límite total de imágenes. Los archivos se guardan fuera del document root y se reutilizan por URL en productos, categorías y portadas de blog. Las ofertas no tienen programación por fecha; el stock requiere el endpoint de ajustes de inventario. Los cambios de catálogo/publicaciones se reflejan en el sitemap dinámico y en los metadatos PHP sin recompilar.
- El login administrativo utiliza la API existente con sesión por cookie HttpOnly y CSRF; las rutas administrativas requieren validar `/api/v1/auth/me`, excepto `/admin/login`. Angular prerenderiza solo las rutas estáticas configuradas; PHP sirve metadatos de recursos dinámicos antes de cargar el shell del cliente.

## Decisiones comerciales

- Se permiten productos simples y productos con variantes.
- Descuentos por cantidad configurables por producto; el umbral se cuenta por variante, se aplica a todas sus unidades y se acumula sobre el precio de oferta cuando no existe un precio específico de variante.
- Los clientes pueden comprar como invitados.
- No se exige registro.
- Los pagos se validan manualmente.
- El cliente adjunta un comprobante.
- Los envíos se gestionan manualmente.
- Las tarifas fijas de envío son Puerto Colombia $17.000, Barranquilla $13.000, Galapa $15.000 y Soledad $10.000. En los demás municipios, la transportadora define el costo; el pedido puede continuar, pero la tarifa no se suma al total y queda marcada como pendiente de cotización. Los productos digitales no tienen tarifa; en carritos mixtos solo aplica el envío físico.
- El administrador gestiona pedidos, pagos, inventario, envíos y métricas.

## Política de inventario CONFIRMADA

El inventario se descuenta exclusivamente cuando el administrador aprueba el pago.

- Crear pedido: no descuenta stock.
- Adjuntar comprobante: no descuenta stock.
- Aprobar pago: descuenta stock.
- Rechazar pago: no descuenta stock.
- Cancelar pedido pagado: debe gestionar la devolución del inventario.

Los descuentos deben realizarse dentro de transacciones SQL, utilizando bloqueos SELECT FOR UPDATE para evitar ventas simultáneas de las mismas existencias.

Los productos simples utilizan productos.stock.
Los productos con variantes utilizan producto_variantes.stock.
Nunca se deben descontar ambas existencias para el mismo producto.

Cada movimiento debe quedar registrado en movimientos_inventario.

## Estados de pedidos

- pendiente_pago
- pago_confirmado
- en_preparacion
- listo_para_envio
- enviado
- entregado
- cancelado
- reembolsado

## Estados de pagos

- pendiente
- reportado
- aprobado
- rechazado

## Base de datos

Nombre: designli_database.

El dump inicial del 2 de diciembre de 2026 tenía 19 tablas físicas y 2 vistas. Después se aplicaron en `designli_database` las migraciones de Blog y pedidos digitales, agregando cuatro tablas; la migración de tarifas añadió `tarifas_envio_ciudad`, y la migración DIVIPOLA añadió `municipios_colombia`, para un total de 25 tablas físicas y 2 vistas.
Las cuatro tablas agregadas por las migraciones de Blog y pedidos digitales son InnoDB; existen los campos `tipo_entrega` y `requiere_envio`; las direcciones son nullable; las claves foráneas e índices están presentes; `blog.gestionar` está asignado a `Administrador` y `Superadministrador`; y los cuatro CHECK constraints defensivos están activos. La revisión final no detectó ajustes adicionales de esquema. No se conectó directamente al servidor para hacer esas verificaciones.
La usuaria confirmó que ejecutó correctamente las migraciones `20261202_create_city_shipping_rates.sql` y `20261215_configure_divipola_shipping_and_quote_state.sql`; esta última carga los 1.103 municipios, las cuatro tarifas fijas y el indicador `pedidos.envio_por_cotizar`. No se verificó directamente la base desde el entorno de desarrollo.
La usuaria confirmó que aplicó manualmente en la base productiva todas las migraciones disponibles, incluida `20261219_create_product_quantity_discounts.sql`. No se verificó directamente la base productiva; para cualquier base nueva se debe revisar su esquema y aplicar solo las migraciones faltantes.

Tablas principales:

- categorias
- clientes
- configuracion
- detalle_pedido
- direcciones
- movimientos_inventario
- pagos
- pedidos
- tarifas_envio_ciudad
- municipios_colombia
- permisos
- productos
- producto_imagenes
- producto_variantes
- roles
- rol_permisos
- usuarios
- usuario_roles
- pedido_historial_estados
- envios
- articulos_blog
- producto_archivos_digitales
- pedido_descargas
- pedido_descargas_eventos

Vistas:

- vw_inventario_productos
- vw_pedidos_resumen

La usuaria confirmó que la base de datos actual no contiene una tabla `redirecciones_seo`; no asumir que existe ni integrarla como tabla existente.

Las tablas comerciales todavía no tienen productos ni pedidos de prueba.

## Seguridad y reglas técnicas

- Usar el proxy de staging para probar el frontend local contra el backend remoto; no configurar credenciales en el frontend ni apuntar pruebas con escritura al backend de producción.
- Utilizar PDO y consultas preparadas.
- Validar todos los datos en el backend.
- Contraseñas con password_hash y password_verify.
- Control de acceso basado en roles y permisos.
- Proteger las sesiones administrativas.
- Validar comprobantes y archivos cargados.
- Usar transacciones para operaciones comerciales críticas.
- No exponer credenciales ni archivos sensibles.
- Mantener snapshots de los productos y variantes comprados.

## Roles iniciales

- Superadministrador
- Administrador
- Inventario
- Ventas

## Estado del proyecto

La fase de diseño y ajustes principales de la base de datos está terminada. Las migraciones de Blog, pedidos digitales, tarifas de envío y catálogo DIVIPOLA están aplicadas en `designli_database`; la usuaria confirmó que la última migración terminó correctamente. No se conectó directamente al servidor para hacer una verificación independiente.
Las relaciones de pedidos, pagos y movimientos de inventario están verificadas.
La política de descuento de inventario está confirmada.
La usuaria confirmó que las 225 URLs de `seo/migration/legacy-url-inventory.csv` son URLs históricas reales y solicitó redirigir solo cuando haya un destino actual razonable. Se documentaron las equivalencias directas y condicionales en la matriz y en `.htaccess`; los slugs de productos, categorías y artículos solo redirigen si el registro correspondiente está activo/publicado. Las URLs sin equivalente permanecen en 404; no se inventan destinos para slugs distintos. La validación en el hosting y el corte aún están pendientes.

### Avances recientes

- El detalle de producto muestra el stock restante según la cantidad elegida; la nota de imagen de referencia no aparece en Insumos y materiales. La imagen de catálogo abre el producto. En el selector de variantes se muestran solo los valores de sus atributos, sin repetir sus nombres ni el nombre de variante.
- El dashboard consulta las métricas y los productos más vendidos desde la API.
- El blog público usa la API para listar y mostrar artículos; la sección «Nuestros Blogs» de Nosotros reutiliza el mismo listado de publicaciones. El panel incluye creación/edición, filtros, paginación, carga de portada y campos SEO. Las tarjetas del listado son uniformes y el grid tiene un ancho máximo para mantenerlas compactas. PHP incluye en la respuesta HTML inicial los metadatos actuales y `BlogPosting` de los artículos; el sitemap dinámico recoge artículos publicados y programados cuya fecha ya llegó.
- Datos comerciales confirmados para SEO: nombre «Design Lila», tienda 100 % virtual, sin dirección física, cobertura en Colombia y atención 24 horas. El schema usa `OnlineStore`, sin inventar una dirección.
- La tienda pública está adaptada a móvil: el navbar ofrece un sidebar con cierre por botón, clic fuera y Escape; las páginas públicas revisadas no presentaron desbordamiento horizontal en viewports de 375 y 800 px. El contador del carrito se mantiene junto al icono en el sidebar.
- El checkout consulta los municipios DIVIPOLA y crea pedidos físicos con tarifas fijas o con envío pendiente de cotización. La usuaria confirma que el punto 1 de pendientes ya quedó resuelto. No existe cobro automático posterior de una tarifa cotizada.
- La gestión de pedidos del panel existe. La pantalla de productos digitales sigue siendo un placeholder y no reemplaza la gestión de archivos/entregas digitales pendiente.
- Las pruebas dirigidas de Checkout, Blog y Nosotros pasaron 5/5; `npm run build` termina correctamente y prerenderiza seis rutas. Se eliminó el atributo HTML suelto que provocaba `InvalidCharacterError`.
- La prueba dirigida del selector de variantes pasó 4/4 y el build terminó con código 0.
- Se registró el locale `es-CO` para `DatePipe` y se corrigieron los textos con codificación dañada del checkout.
- La alineación del grid de «Nuestros Blogs» en Nosotros se marca como completada según confirmación de la usuaria.
- En la prueba local de Blog, los endpoints públicos de listado y detalle respondieron HTTP 200; PHP no reporta errores de sintaxis y la conexión a MariaDB pasó. La usuaria confirma que probó el módulo administrativo de Blog y funciona; no se realizaron cambios de contenido durante las comprobaciones de esta sesión.
- PHP local usaba UTC y MariaDB usaba la zona horaria `SYSTEM` (reloj local UTC−5). Se configuró `APP_TIMEZONE=America/Bogota` para las solicitudes PHP; queda por comprobar y alinear la zona de la base de datos del servidor al desplegar.

## Próximos pasos pendientes

- Según confirmación de la usuaria, el punto 1 del listado anterior está resuelto.
- **Implementado en código, pendiente de validación integrada:** CRUD `delivery_type`, carga de PDF/ZIP privados, checkout físico/digital/mixto, envío y stock físico, concesión de descargas al aprobar pagos, email SMTP con reintento, descarga con límite/expiración/auditoría, y revocación al cancelar/reembolsar. Ejecutar validaciones en PHP 8.4, Composer y MariaDB antes de declarar estable el contrato.
- Configurar SMTP primero en staging, cuando se disponga de las credenciales privadas del proveedor y una dirección de prueba; configurar producción al desplegar. Las credenciales van únicamente en el `.env` privado del servidor, nunca en el repositorio ni en el chat.
- `.cpanel.yml` quedó configurado para el dominio principal: frontend en `/home/designli/public_html` y backend fuera del document root en `/home/designli/designlila-backend`, con Composer/PHP 8.4. La tarea requiere el `.env` privado y se detiene si detecta el código principal de WordPress; antes del corte hay que respaldar WordPress y conservar/migrar los medios necesarios. No se ha desplegado ni probado esta distribución en el hosting.
- **Bloqueo urgente de seguridad:** se retiró del seguimiento actual de Git `backend/.env` (se conserva localmente ignorado) y el archivo de configuración de correo con credenciales; `backend/.env.example` se reemplazó por una plantilla sin secretos y el despliegue excluye `.env*`. Las credenciales que hayan estado en esos archivos pueden seguir en el historial remoto y deben revocarse/rotarse antes de producción. No incluir sus valores en mensajes ni volver a versionarlos.
- Se corrigió el fallback Apache/cPanel para rutas públicas y se arreglaron dos imports de tests. Validar en staging enlaces directos y recargas de rutas públicas y privadas.
- **Pospuesto por decisión de la usuaria:** implementar el módulo de administración de productos/archivos digitales y su flujo de entrega; `digital-products` es actualmente un placeholder. La gestión general de pedidos ya existe.
- La matriz de 225 URLs fue confirmada por la usuaria como fuente histórica real. Se prepararon redirecciones 301 para destinos estáticos equivalentes, y las reglas por slug consultan el catálogo/publicaciones vigentes antes de redirigir. Faltan validar estados HTTP, slugs existentes, canonicales y sitemap en el hosting. No se recibieron metadatos individuales de Yoast para reproducir los valores históricos.
- **Hecho en código; pendiente de validar en hosting:** PHP sirve metadatos y JSON-LD actuales para productos, categorías y artículos; el sitemap refleja automáticamente productos/categorías activos y artículos publicados. Comprobar respuesta HTTP, schema y canonical por recurso al desplegar.
- Validar `robots.txt`, todas las URLs del sitemap, canonicales, `www`/HTTPS y exclusiones de checkout/admin en staging y producción.
- **Pendiente de corte:** desplegar en el hosting después de respaldar el sitio anterior, verificar el `.env` privado y conservar medios necesarios; luego comprobar en producción redirecciones, sitemap, `robots.txt`, `www`/HTTPS, metadatos y JSON-LD. La matriz ya no es provisional como fuente de URLs, pero los recursos de destino por slug y el comportamiento del hosting aún requieren validación.
- El build de despliegue validado en esta revisión prerenderiza dos rutas estáticas (`contacto` y `nosotros`); productos, categorías y artículos se resuelven dinámicamente en PHP. Volver a comprobar los artefactos y la respuesta HTTP después de desplegar en staging.
- La suite completa de Angular pasó tras alinear expectativas y mocks con las rutas, la paginación y los componentes actuales; la última ejecución reportó 58 archivos y 158 pruebas aprobados. El caso de 50 variantes conserva un timeout ampliado porque bajo carga compartida superaba el límite predeterminado; también pasa aislado.
- La base actual no contiene `redirecciones_seo`; las reglas se implementan en `.htaccess` y en las rutas condicionales PHP. No crear una tabla de redirecciones sin necesidad.
- Validar las reglas, páginas, sitemap y redirecciones con un crawl comparativo antes del cambio de dominio/plataforma. No publicar la migración ni cambiar slugs hasta aprobar el inventario y el plan de redirecciones.
- Probar en el hosting los módulos del backend contra la base de datos real y verificar los permisos iniciales antes de habilitar operaciones comerciales.
- Confirmar en el despliegue que PHP y la sesión MySQL/MariaDB usen `America/Bogota` al programar artículos. El entorno local ya configura PHP en esa zona; no se modificaron fechas existentes.

Ya se recibieron CSV de rendimiento/cobertura de Search Console y una copia de `.htaccess`; el período de los CSV no está indicado, cobertura contiene conteos sin URLs y faltan metadatos individuales históricos de Yoast. La usuaria confirmó que la matriz de 225 URLs es auténtica y se documentaron equivalencias seguras; no se recibieron las URLs de estados específicos de cobertura. La tabla `redirecciones_seo` no existe en la base actual. No compartir credenciales ni accesos. Mantener staging `noindex`, hacer respaldo antes del corte y usar 301 solo a equivalentes verificados.

## Forma de trabajo

- Trabajar paso a paso.
- Revisar primero el código existente antes de modificarlo.
- No recrear tablas que ya existen.
- No modificar el esquema sin justificarlo.
- Entregar código completo y funcional.
- Explicar dónde crear cada archivo.
- Priorizar seguridad, mantenibilidad y compatibilidad con el hosting.
- No asumir que una operación fue ejecutada sin comprobarlo.
