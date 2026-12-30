# Revisión de fuentes SEO para migración

Análisis original: 7 de noviembre de 2026. Fuente canónica observada: `https://www.designlila.com/`. La sección final registra decisiones posteriores (2026-12-29) y reemplaza las conclusiones de planificación que quedaron superadas; no implica que se haya desplegado en producción.

## Dominio de pruebas y dominio final

El frontend se probará en `https://dev.designlila.com/` y, al migrar, se servirá en el dominio SEO existente `https://www.designlila.com/`. `dev` es un subdominio distinto del host principal, aunque ambos pertenecen al dominio registrable `designlila.com`; no se deben tratar como la misma URL ni publicar el staging como sitio indexable.

- Configurar el host/base URL por entorno, sin codificar `dev` en rutas, canonicales, sitemap ni datos persistidos. El entorno de producción debe emitir URLs absolutas de `https://www.designlila.com/`.
- Proteger el staging con autenticación. Mientras esté en pruebas, añadir `noindex` global (idealmente también `X-Robots-Tag`) y no incluirlo en sitemaps públicos. No depender solo de `robots.txt`, porque bloquear el rastreo impide que Google vea el `noindex`.
- En QA, comprobar que al desplegar en producción las canonicales, enlaces absolutos, sitemap, Open Graph y datos estructurados usan el dominio principal. No redirigir `dev` al dominio principal hasta que el corte esté aprobado.
- El lanzamiento final conserva el dominio principal actual y migra la aplicación detrás de él; por tanto, se deben preservar primero las rutas y slugs históricos. El cambio de host en staging no sustituye el mapa de URLs ni la auditoría de las redirecciones de WordPress.

## Conclusión ejecutiva

En el análisis original, los archivos solo permitían iniciar el mapa: faltaban metadatos individuales y reglas WordPress. La usuaria confirmó después que la matriz de 225 URLs sí contiene las URLs históricas reales y solicitó redirigir a destinos actuales cuando sean pertinentes. La política de corte conserva host `www`, HTTPS y rutas canónicas actuales; no renombra slugs.

Search Console muestra URLs con rendimiento que no figuran en los sitemaps entregados. Por eso el sitemap no debe ser la única fuente para decidir qué rutas conservar. En la captura original, `/shop/` respondía con 301 a la URL larga de tienda; la nueva migración redirige tanto esa variante como la URL larga/paginada a `/tienda/`.

El mapa y las equivalencias solicitadas ya están documentados; falta validarlos en el hosting y respaldar WordPress antes del corte. No desplegar hasta completar esos prerrequisitos.

## Archivos recibidos y alcance

- Los nueve sitemaps XML describen 208 entradas y 207 URLs únicas. La URL larga de la tienda está duplicada entre el sitemap de páginas y el de productos.
- `robots.txt` contiene reglas específicas de WordPress/WooCommerce y referencia el índice `sitemap_index.xml`; se debe adaptar al nuevo sitio, no copiarlo ciegamente.
- `ajustes de yoast_Seo.txt` documenta ajustes globales de Yoast. Incluye Yoast SEO 28.5, `/%postname%/`, el host sin `www` en la opción `home_url`, sitemap y schema habilitados, y perfiles globales de título/schema para contenido. No contiene un inventario de campos SEO individuales por URL ni reglas de redirección.
- `Metadatos.csv` solo contiene la URL del sitemap, no metadatos de páginas.
- El ZIP `wordpress-seo.zip` es el código fuente del plugin Yoast SEO (2.441 entradas, aproximadamente 5,3 MB), no una copia/exportación del contenido, la base de datos, la configuración por página ni las redirecciones del sitio. No hace falta incorporarlo ni extraerlo en el repositorio de la aplicación.
- El ZIP `https___www.designlila.com_-Https-2026-11-07.zip` contiene un gráfico de estado HTTPS de 90 días. En la última fecha, 2026-11-06, reporta 37 URLs HTTPS y 0 URLs HTTP; `Tabla.csv` solo trae encabezados. Esto no es un inventario de las 207 URLs ni certifica que cada URL redirija correctamente.
- El ZIP `https___www.designlila.com_-Performance-on-Search-2026-11-07 (1).zip` contiene siete CSV de Search Console: gráfico, consultas, páginas, países, dispositivos, apariencia y filtros. El filtro declarado es búsqueda web y últimos 16 meses. El gráfico incluido tiene datos del 2026-03-18 al 2026-11-05 (233 días).

## Evidencia adicional recibida (2026-12-16)

Estos archivos amplían el inventario, pero los CSV nuevos no incluyen el rango de fechas ni los filtros aplicados. Por eso sus valores se registran aparte y no reemplazan ni se comparan directamente con el informe anterior, cuyo gráfico cubre del 2026-03-18 al 2026-11-05.

| Archivo | Datos visibles | Lectura para la migración |
|---|---|---|
| `Consultas.csv` | 626 filas; suma visible de 352 clics y 12.780 impresiones. «carpeta prenatal»: 216 clics, 6.749 impresiones, posición media 8,18. | La intención de búsqueda principal corresponde al producto de carpeta prenatal. La suma de consultas puede omitir consultas anonimizadas; no se debe interpretar como el total del sitio. |
| `Páginas.csv` | 200 filas; suma visible de 721 clics y 22.024 impresiones. `/product/carpeta-prenatal-personalizada/`: 400 clics, 12.491 impresiones, posición 8,36; `/`: 106 clics, 661 impresiones, posición 3,10; `/shop/`: 13 clics, 158 impresiones, posición 2,89. | Priorizar la conservación del producto principal, la portada y la ruta de tienda en el mapa. La URL de producto usa el patrón histórico `/product/{slug}/`; no sustituirla por la ruta de la aplicación nueva sin una equivalencia y una 301 aprobadas. |
| `Problemas críticos.csv` | 56 rastreadas actualmente sin indexar; 18 descubiertas actualmente sin indexar; 141 excluidas por `noindex`; 10 404; 10 bloqueadas por `robots.txt`; 5 con redirección; 1 otro 4xx; 1 alternativa con canonical; 0 Soft 404. | El archivo contiene conteos, no las URLs afectadas. No se puede clasificar ni redirigir una URL a partir de estos totales. No retirar `noindex` en bloque: primero identificar las páginas y confirmar cuáles deben indexarse. |

La diferencia entre las sumas visibles de consultas (352 clics) y páginas (721 clics) puede deberse a consultas anonimizadas no incluidas, además de que el rango/filtros no están confirmados. No tratarla como un error del sitio ni comparar estos totales con el informe anterior hasta confirmar el rango.

La captura del índice de sitemap muestra `https://designlila.com/sitemap_index.xml` (sin `www`) y nueve sitemaps hijos bajo `https://www.designlila.com/`: `post`, `page`, `product`, `elementor-hf`, `category`, `product_brand`, `product_cat`, `product_tag` y `author`. Esta diferencia de host debe verificarse y resolverse para que índice, hijos, canonicales y host final usen una sola forma.

El `.htaccess` aportado contiene reglas de LiteSpeed y el rewrite estándar de WordPress a `index.php`, pero no reglas explícitas `Redirect`, `RedirectMatch` ni `R=301`. No explica por sí solo la redirección 301 de `/shop/` observada anteriormente; falta identificar si la gestiona un plugin, cPanel, el servidor u otra capa. La usuaria confirmó que la base de datos actual no tiene una tabla `redirecciones_seo`; no solicitar ni consultar filas de esa tabla como si existiera.

No se recibió una exportación de metadatos individuales de Yoast ni una lista de URLs para los estados de cobertura. `WP All Import` está orientado a importar contenido y no sustituye una exportación de metadatos SEO; no usar su ausencia de resultados como evidencia de que no existan datos de Yoast.

## Hallazgos de Search Console

`Páginas.csv` reporta 184 URLs, con una suma por filas de 613 clics y 18.763 impresiones. Las páginas de mayor relevancia incluyen:

| URL | Clics | Impresiones | Importancia para la migración |
|---|---:|---:|---|
| `/product/carpeta-prenatal-personalizada/` | 349 | 11.270 | Producto prioritario; mantener su ruta y contenido, imágenes, canonical y marcado de producto. |
| `/` | 93 | 608 | Conservar la portada y sus metadatos/canonical actuales. |
| `/product/bolsa-pvc-transparente/` | 17 | 88 | Conservar ruta de producto. |
| `/shop/` | 13 | 158 | Aunque no está en el sitemap, recibe clics; actualmente responde 301 a la ruta larga de tienda. |
| `/ideas-de-regalos-personalizados-en-barranquilla-para-sorprender-este-mes/` | 12 | 229 | Artículo con tráfico; preservar su URL raíz y contenido. |
| `/product/botellas-de-agua-personalizadas/` | 10 | 298 | Conservar ruta de producto. |
| `/product/caja-premium-cr7/` | 9 | 161 | Revisar en el mapa de rutas/productos y conservar o redirigir a un equivalente pertinente. |
| `/product/rompecabezas-sublimable/` | 9 | 43 | Revisar en el mapa de rutas/productos y conservar o redirigir a un equivalente pertinente. |
| `/regalos-para-emprendedores-ideas-utiles-y-creativas-que-si-aportan-valor/` | 8 | 1.066 | Artículo con impresiones; conservar contenido, URL y enlaces internos. |

La suma de clics/impresiones del CSV de páginas (613/18.763) no coincide con la suma del gráfico por día (602/16.792). Antes de usar agregados como KPI de referencia, se debe exportar de nuevo ambas vistas con el mismo rango y filtros, y guardar el total mostrado por Search Console. No inferir rendimiento nulo a partir de una URL ausente de este CSV: el reporte de páginas no es un informe de estado de indexación.

El informe contiene además 18 URLs con rendimiento que no aparecen en los sitemaps proporcionados. Incluye `/shop/`, un archivo de testimonios, URLs de eventos, productos/categorías y páginas de archivo paginadas. La matriz registra todas para que se decida individualmente qué se conserva, qué se excluye por no ser contenido público útil y qué necesita redirección. Algunas tienen muy pocas impresiones, pero no se deben redirigir automáticamente a la portada.

La apariencia en búsquedas suma 385 clics y 12.724 impresiones en “Fragmentos de productos”, y 39 clics y 94 impresiones en “Fichas de comerciantes”. El nuevo catálogo debe conservar datos de producto fiables y generar JSON-LD correcto de `Product`/`Offer` —precio, disponibilidad, imagen, SKU y moneda reales—, junto con organización y breadcrumbs. Validar el marcado actual y el nuevo con herramientas de resultados enriquecidos; no asumir que activar el schema de Yoast equivale a conservar todos los tipos/datos generados por WooCommerce.

Un CSV separado de cobertura de indexación, fechado entre agosto y octubre, termina con 161 indexadas y 37 sin indexar. El informe de incidencias lista 1 Soft 404, 27 “Rastreada: actualmente sin indexar” y 9 “Descubierta: actualmente sin indexar”, sin adjuntar las URLs afectadas ni su validación. Hace falta exportar los detalles de esas URLs y revisarlas antes de decidir destinos.

## Patrones actuales de URL

Conservar durante el primer lanzamiento:

- Host canonical `https://www.designlila.com/`. Las opciones de Yoast exportadas declaran `home_url = "https://www.designlila.com"` (sin `www`), mientras que los sitemaps y las páginas HTML inspeccionadas usan `www`. Verificar `www` como host final en Search Console y asegurar una sola redirección permanente desde el host no canonical.
- Barra final.
- Productos: `/product/{slug}/`.
- Categorías de productos: `/product-category/{slug}/`.
- Publicaciones: `/{slug}/`.
- Categorías de blog: `/category/{slug}/`.
- Marca: `/marca/{slug}/`.
- Página de tienda: conservar inicialmente la URL larga del sitemap; mantener `/shop/` como alias 301 según el comportamiento actual o acordar una única canonical nueva y dirigir ambas rutas en un solo salto.
- Canonicalizar las formas URL codificada y Unicode de slugs históricos sin alterar accidentalmente el recurso. No normalizar slugs con emoji o numéricos sin confirmar la equivalencia.

Para URLs de contenido nuevo, utilizar slugs cortos, descriptivos, estables, en minúsculas y separados por guiones. Esta buena práctica no justifica renombrar en bloque URLs históricas que ya reciben enlaces o tráfico. Si una página antigua debe cambiar de ruta, registrar origen → equivalente exacto, hacer una sola redirección 301 server-side, actualizar enlaces internos/canonical y retirar la URL antigua del sitemap nuevo.

Las rutas de artículos en la raíz y las páginas estáticas pueden compartir el mismo patrón. La nueva aplicación debe resolver explícitamente cada URL histórica y evitar colisiones ambiguas entre tipos de contenido. Las variantes de producto deben usar la canonical del producto principal, salvo que exista una estrategia de contenido indexable independiente aprobada.

## Metadatos, directivas y sitemap

- Mantener por URL el título, descripción y canonical individual que realmente publica Yoast; la configuración general no reemplaza los valores específicos.
- Generar desde el primer HTML rastreable (SSR o prerender según las capacidades del frontend) `title`, descripción, canonical absoluto, `robots`, Open Graph/Twitter y JSON-LD. No depender solamente de cambios de metadatos ejecutados tras cargar JavaScript en el navegador.
- Recuperar el estado individual `index/noindex`, canonical, títulos, descripciones, imágenes sociales y tipo de schema de cada contenido.
- El sitemap nuevo debe listar solo URLs canonicales con respuesta 200 y habilitadas para indexación. Corregir la entrada duplicada de tienda; excluir plantillas de Elementor, archivos funcionales/noindex y páginas de resultados internos según una política validada.
- El sitemap entregado contiene carrito, checkout, `store-manager`, autor y plantillas de header/footer. No decidir su destino solamente por presencia en el sitemap: revisar estado/canonical, URLs de Search Console, enlaces y función. Normalmente carrito, checkout y administración no deben indexarse ni aparecer en el sitemap; su funcionalidad no se elimina por eso.
- La propietaria confirmó que el nombre comercial público correcto es «Design Lila». La exportación histórica de Yoast conserva `website_name = "Designlila"`, `company_name = "Desing Lila"` y `company_alternate_name = "DSL"`; corregir y verificar esos valores en Yoast antes de la migración, sin asumir que «DSL» es un nombre alternativo oficial.
- Adaptar `robots.txt`, conservar el sitemap final y no bloquear por `robots.txt` URLs que Google aún necesita rastrear para ver una redirección o una etiqueta `noindex`.

## Datos históricos faltantes y validación pendiente

1. Confirmar, si está disponible, el rango/filtros de `Consultas.csv` y `Páginas.csv` del 2026-12-16 y obtener las URLs específicas de estados de cobertura que hoy solo aparecen como conteos. Estos datos sirven para monitoreo y priorización; no bloquean el mapa de las 225 URLs confirmadas.
2. La exportación de metadatos SEO individuales de Yoast no se recibió. La aplicación usa los metadatos actuales disponibles en su base de datos; si se necesita preservar los textos históricos exactos, hace falta comparar/exportar título, descripción, canonical, `index/noindex`, Open Graph y schema por URL.
3. No se identificó qué plugin gestionaba las redirecciones WordPress. Las equivalencias definidas aquí se sirven desde `.htaccess` y PHP; no se requiere una tabla `redirecciones_seo`.
4. En código, `/shop/`, la URL larga y su paginación redirigen a `/tienda/`; también se configuraron equivalencias para páginas antiguas, archivos de blog/tienda y testimonios. Productos, categorías y artículos solo redirigen si el recurso actual está activo/publicado y conserva el slug. Los seis casos sin destino semántico responden 404. Falta probar respuestas reales y existencia de cada destino en el hosting.
5. PHP sirve en el HTML inicial el título, descripción, canonical, Open Graph y schema de productos, categorías y artículos, pero el cuerpo de esas páginas se carga en Angular (no hay SSR del contenido). El sitemap se genera dinámicamente con productos/categorías activos y artículos publicados. El hosting aún debe validar HTTP, robots, sitemap y renderizado; staging conserva su `noindex`.

## Matriz de URLs

La matriz [legacy-url-inventory.csv](./legacy-url-inventory.csv) contiene 225 filas: 207 URLs únicas de sitemaps, enriquecidas con métricas del informe anterior cuando coinciden, y 18 URLs adicionales vistas en el informe de rendimiento anterior. La usuaria confirmó que esas URLs históricas son reales. La columna `initial_action` documenta acciones concretas: 198 redirecciones condicionales por slug, 19 301 estáticas, 2 URLs que se sirven directamente y 6 404 por falta de equivalente semántico. No se mezclaron los nuevos totales del 2026-12-16 porque su período es desconocido. `performance_data_status = not_in_page_performance_export` solo significa que no hay una fila en ese CSV; **no significa que la URL esté desindexada**.

## Secuencia segura de migración

1. Respaldar WordPress, base de datos, archivos y reglas vigentes; mantener WordPress disponible como rollback.
2. Usar la matriz ya clasificada; mantener las redirecciones condicionales por slug y revisar en la base productiva qué destinos están realmente activos/publicados. No renombrar slugs durante el corte.
3. Cargar muestras y contenido en `dev.designlila.com`, con autenticación y `noindex`. Verificar las URLs prioritarias, y probar explícitamente la configuración de producción para que canonicales, enlaces absolutos y sitemap usen `www.designlila.com`; evitar cadenas/loops y canonicales inconsistentes.
4. Revisar HTML de respuesta inicial, metadatos, imágenes, JSON-LD, breadcrumbs, sitemap, robots, enlaces internos y páginas de paginación.
5. Ejecutar un crawl comparativo de todas las URLs antiguas y destinos en el hosting, verificando que no haya cadenas/loops, 301 incorrectas ni soft 404; los seis destinos sin equivalencia deben permanecer en 404.
6. Desplegar con rollback listo, enviar el nuevo sitemap y monitorear Search Console, logs 404, URLs excluidas, consultas y conversiones. Mantener las redirecciones mientras las URLs antiguas sigan recibiendo enlaces o tráfico.

## Actualización de decisiones y preparación de producción (2026-12-30)

La usuaria confirmó que las 225 URLs de `legacy-url-inventory.csv` son las URLs históricas reales y pidió redirigir únicamente cuando exista un destino actual razonable. La matriz fue actualizada con los destinos/acciones de migración y `.htaccess` implementa:

- Productos y categorías: 301 a `/productos/{slug}/` y `/categorias/{slug}/` solo si el producto/categoría con el mismo slug está activo.
- Artículos históricos en la raíz: 301 a `/blog/{slug}/` solo si el artículo con ese slug está publicado.
- Páginas antiguas de tienda, contacto, nosotros, privacidad, términos, carrito y checkout: 301 al equivalente actual.
- Archivos antiguos de autor/categoría de blog al índice `/blog/`; marca, etiqueta y paginación de tienda al catálogo `/tienda/`; testimonios a `/#testimonios`.
- Eventos retirados, plantillas Elementor y rutas de administración sin equivalente público: 404, sin redirección a la portada o a una página irrelevante.

El `.cpanel.yml` ahora apunta a `/home/designli/public_html` y deja el backend en `/home/designli/designlila-backend`, fuera del document root. La tarea no elimina el WordPress anterior; exige el `.env` privado y falla si detecta los archivos principales de WordPress. El respaldo del sitio y la conservación de medios necesarios son prerrequisitos. La usuaria confirmó que aplicó manualmente todas las migraciones de la base productiva; no se verificó directamente el esquema y no deben repetirse.

El cambio está preparado en código, pero no se ha hecho push ni despliegue. Quedan por confirmar en el hosting las rutas/archivos reales, el `.env` privado, la disponibilidad de Composer/PHP, respuestas 200/301/404, canonicales, `robots.txt`, sitemap y datos estructurados. El sitemap dinámico agrega automáticamente productos activos nuevos, lo que permite su descubrimiento al volver a rastrearlo; Google determina cuándo y si los indexa. No se recibieron los metadatos individuales históricos de Yoast, por lo que se usan los metadatos actuales disponibles en la aplicación.
