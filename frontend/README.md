# Frontend Design Lila

Frontend Angular 21 con componentes standalone, TypeScript estricto, SCSS y rutas diferidas. El panel incluye el inicio de sesión con sesión/CSRF del backend y el Dashboard está en desarrollo; las demás páginas de la tienda y del panel siguen siendo marcadores.

## Desarrollo

```powershell
npm ci
npm start
```

Antes de iniciar Angular, levanta la API local siguiendo las instrucciones de `../backend/README.md` y asegúrate de usar PHP 8.4 o superior. `npm start` inicia Angular en `http://localhost:4200/` y reenvía `/api/` a `http://127.0.0.1:8000`; el navegador nunca se conecta directamente a MariaDB. El acceso a `/admin/dashboard` requiere una sesión válida. `/admin/login` obtiene primero el token CSRF y luego inicia sesión con la cookie HttpOnly del backend; no almacena la contraseña ni la sesión en el navegador.

## Verificación y build

```powershell
npm test -- --watch=false
npm run build
```

El build estático se genera en `deploy/browser`, en la ruta que espera el despliegue existente de cPanel. El sitio conserva `noindex, nofollow`; no se debe habilitar indexación ni desplegar a producción.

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

- Átomos: `app-button` (sólido, contorno y suave), `app-icon` (iconos Lucide), `app-badge` (neutral, marca e item), `app-input`, `app-textarea` y `app-select`.
- Moléculas: `app-navigation-item`, `app-card`, `app-pagination` y `app-filter-chips`, con desplazamiento horizontal.
- Organismos: `app-page-header`, con eyebrow, título, descripción y un slot opcional para acciones.

Consulta la [guía de componentes](./COMPONENTS.md) para ver las APIs y ejemplos de uso de cada componente, incluidos formularios reactivos, paginación y filtros. `app-card` proyecta contenido y admite dimensiones y layouts configurables; los controles de formulario implementan `ControlValueAccessor`; y `app-input` admite `type="date"` y atributos `min`, `max` y `step`.

Los iconos de Lucide se cargan bajo demanda desde jsDelivr; el navegador necesita conexión a Internet para mostrarlos.
