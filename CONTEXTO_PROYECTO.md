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
- Angular usa prerenderizado estático (SSG) para portada, productos y categorías activas desde la API. El build predeterminado es staging `noindex`; el build de producción es explícito y genera sitemap solo para HTML indexable. Las rutas de blog actualizan sus metadatos en el navegador, pero los artículos no tienen todavía HTML individual prerenderizado.
- El panel Angular implementa login con sesión/CSRF y CRUD administrativo para productos simples y con variantes, precios de oferta y categorías, usando los endpoints existentes de la API. Los cambios de catálogo se guardan en MariaDB sin redesplegar el frontend.
- El panel incluye gestión de tarifas de envío por ciudad y departamento. El catálogo DIVIPOLA contiene los 1.103 municipios oficiales; Puerto Colombia, Barranquilla, Galapa y Soledad tienen tarifa fija. Los demás destinos pueden crear pedidos con el envío marcado como pendiente de cotización y fuera del total.
- El módulo Blog incluye panel Angular, API PHP y páginas públicas. La migración `backend/database/migrations/20261126_create_blog.sql` ya se aplicó en `designli_database`; el postflight confirmó la tabla, la FK del autor y el permiso para los roles administrativos. El editor permite crear/editar artículos, filtrarlos y paginarlos, publicar o programar, y configurar título/descripción SEO, slug, etiquetas y texto alternativo de portada. El contenido se conserva como texto plano. La portada sí se carga con `app-image-upload` y se guarda como URL de Cloudinary.
- El panel permite cargar imágenes JPG, PNG y WebP originales (sin recomprimir), hasta 10 MiB por archivo y 25 MiB por carga. Los archivos se guardan fuera del document root y se reutilizan por URL en productos, categorías y portadas de blog. Las ofertas no tienen programación por fecha; el stock requiere el endpoint de ajustes de inventario. Los cambios no regeneran HTML prerenderizado ni sitemap.
- El login administrativo utiliza la API existente con sesión por cookie HttpOnly y CSRF; las rutas administrativas requieren validar `/api/v1/auth/me`, excepto `/admin/login`. El build SSG genera HTML compilado por ruta, no por componente.

## Decisiones comerciales
- Se permiten productos simples y productos con variantes.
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
- redirecciones_seo
- articulos_blog
- producto_archivos_digitales
- pedido_descargas
- pedido_descargas_eventos

Vistas:
- vw_inventario_productos
- vw_pedidos_resumen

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
La migración SEO sigue pendiente de aprobación de URLs y redirecciones, aunque la infraestructura SSG ya está preparada. El entorno de pruebas siempre debe quedar `noindex`; el build de producción indexable no debe desplegarse hasta migrar el contenido real, conciliar los slugs con el inventario y aprobar las redirecciones. No publicar la migración ni cambiar slugs sin esa revisión.

### Avances recientes
- El detalle de producto muestra el stock restante según la cantidad elegida; la nota de imagen de referencia no aparece en Insumos y materiales. La imagen de catálogo abre el producto. En el selector de variantes se muestran solo los valores de sus atributos, sin repetir sus nombres ni el nombre de variante.
- El dashboard consulta las métricas y los productos más vendidos desde la API.
- El blog público usa la API para listar y mostrar artículos; el panel incluye creación/edición, filtros, paginación, carga de portada y campos SEO. Las etiquetas SEO se actualizan en el navegador, pero los artículos no tienen todavía HTML prerenderizado propio ni actualización automática del sitemap.
- El checkout consulta los municipios DIVIPOLA y crea pedidos físicos con tarifas fijas o con envío pendiente de cotización. La usuaria aplicó las migraciones y confirmó que terminaron correctamente. Aún falta probar el flujo completo contra la API y la base de datos; no existe cobro automático posterior de una tarifa cotizada.
- La gestión de pedidos del panel existe. La pantalla de productos digitales sigue siendo un placeholder y no reemplaza la gestión de archivos/entregas digitales pendiente.
- Las pruebas dirigidas de blog finalizaron 5/5 y `npm run build` terminó con código 0; el build aún registra un `InvalidCharacterError` durante prerender y debe investigarse.
- La prueba dirigida del selector de variantes pasó 4/4 y el build terminó con código 0; continúa apareciendo el mismo error de prerender conocido.

## Próximos pasos pendientes
- **Pendiente: validar el checkout de extremo a extremo.** Probar carrito físico, digital y mixto, las cuatro tarifas fijas y un destino por cotizar; verificar creación del pedido, reporte del comprobante y estado visible en administración contra PHP 8.4 y `designli_database`. La usuaria confirmó la aplicación de las migraciones, pero no se ha hecho esta prueba integrada desde el entorno de desarrollo.
- **Pendiente: validar Blog de extremo a extremo.** La migración y el postflight están completos; falta ejecutar validación PHP y pruebas integradas en un entorno con PHP 8.4 y conexión a `designli_database`.
- **Implementado en código, pendiente de validación integrada:** CRUD `delivery_type`, carga de PDF/ZIP privados, checkout físico/digital/mixto, envío y stock físico, concesión de descargas al aprobar pagos, email SMTP con reintento, descarga con límite/expiración/auditoría, y revocación al cancelar/reembolsar. Ejecutar validaciones en PHP 8.4, Composer y MariaDB antes de declarar estable el contrato.
- Configurar SMTP, `APP_BASE_URL` HTTPS y `DOWNLOAD_TOKEN_SECRET` en el `.env` del servidor; no compartir ni versionar estos secretos.
- Implementar el módulo de administración de productos/archivos digitales y su flujo de entrega; `digital-products` es actualmente un placeholder. La gestión general de pedidos ya existe.
- Completar la integración de SEO antes de cambiar slugs o publicar la migración: recopilar las URLs indexadas actuales, metadatos, sitemap.xml, robots.txt, canonicales, datos estructurados y reglas de redirección; contrastarlos con las rutas del nuevo sitio.
- El frontend ya actualiza metadatos SEO en el navegador para el blog; falta servir HTML inicial rastreable con metadatos por artículo y mantener sincronizados HTML, canonicales y `sitemap.xml` tras cambios de contenido/catálogo. Evaluar SSG dinámico o SSR compatible con el hosting y verificar creación, edición, cambio de precio, baja lógica y categoría con respuesta HTML actualizada. No habilitar indexación de producción hasta completar esta validación.
- Verificar qué rutas SSG se generaron realmente en cada build: Angular genera HTML por ruta, no un archivo por componente. El último build local reportó seis rutas prerenderizadas; comprobar cuáles fueron y volver a verificar en staging con productos/categorías activos. Los detalles de artículos de blog siguen siendo cliente solamente.
- Conectar y validar la tabla existente `redirecciones_seo` para servir redirecciones permanentes 301 de las URLs antiguas a sus destinos nuevos. No borrar ni reemplazar reglas existentes.
- Validar las reglas y páginas con el sitemap y una exportación de Search Console antes del cambio de dominio/plataforma. No publicar la migración ni cambiar slugs hasta tener este inventario y un plan de redirecciones.
- Completar los faltantes de Search Console, metadatos individuales, reglas actuales de redirección y equivalencias de URLs documentados en `seo/migration/seo-source-review-2026-11-07.md`; ese documento considera provisionales las propuestas de la matriz hasta cerrar esas revisiones.
- Probar en el hosting los módulos del backend contra la base de datos real y verificar los permisos iniciales antes de habilitar operaciones comerciales.
- Diagnosticar el `InvalidCharacterError` que aparece en el prerender de Angular, aunque el build finalice correctamente.
- Confirmar la zona horaria del servidor y alinearla con la programación de artículos, cuyo campo de fecha no incluye zona horaria.
- Corregir los textos con codificación dañada (`conexiÃ³n`, `mÃ¡ximo`, etc.) en los mensajes del checkout y verificar que no queden textos UTF-8 corruptos.

Para completar la migración SEO se necesitan las exportaciones sin credenciales de las URLs actuales y sus redirecciones, `sitemap.xml`, `robots.txt`, Search Console y metadatos por página de Yoast. El frontend Angular ya está en el repositorio y debe contrastarse con esas fuentes para aprobar rutas y destinos. No compartir `.env`, contraseñas, tokens ni accesos a Search Console.

## Forma de trabajo
- Trabajar paso a paso.
- Revisar primero el código existente antes de modificarlo.
- No recrear tablas que ya existen.
- No modificar el esquema sin justificarlo.
- Entregar código completo y funcional.
- Explicar dónde crear cada archivo.
- Priorizar seguridad, mantenibilidad y compatibilidad con el hosting.
- No asumir que una operación fue ejecutada sin comprobarlo.
