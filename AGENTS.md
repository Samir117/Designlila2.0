# Design Lila 2.0 — instrucciones del proyecto

Estas reglas aplican al repositorio completo. Antes de cada tarea, consulta este archivo, el contexto del proyecto y la documentación del módulo afectado. Respeta las instrucciones de mayor prioridad y no cambies estas convenciones sin explicar el motivo y solicitar autorización.

## Contexto y límites

- Frontend: Angular 21, TypeScript estricto, componentes standalone, Signals cuando correspondan, Angular Router, Reactive Forms y SCSS.
- Backend: PHP nativo 8.4, API REST y MariaDB. El navegador se comunica exclusivamente con la API; nunca accede directamente a MariaDB.
- El backend existente no se modifica sin autorización expresa. No inventes endpoints ni cambies contratos.
- Antes de integrar una operación, consulta `backend/README.md` y `backend/public/docs/openapi.json`. Respeta el envoltorio `{ success, data }`, las sesiones con cookies y el token CSRF en las escrituras protegidas.
- No pongas secretos ni credenciales en el frontend, el repositorio o los mensajes. No uses el backend de producción para pruebas con escritura.
- Conserva las restricciones de SEO y despliegue descritas en `CONTEXTO_PROYECTO.md` y `frontend/README.md`: staging permanece `noindex, nofollow`; el build estático para cPanel se genera en `frontend/deploy/browser`; no publiques en producción ni cambies slugs o redirecciones sin autorización y revisión SEO.
- Todas las rutas administrativas, excepto `/admin/login`, deben validar la sesión mediante un guard que consulta `/api/v1/auth/me`. No las dejes abiertas ni omitas autenticación. El backend sigue siendo la autoridad y protege cada endpoint por sesión y permisos; las escrituras deben enviar CSRF.

## Arquitectura obligatoria

Combina organización por funcionalidades, Atomic Design para componentes globales, Clean Architecture y modularización. Mantén límites claros sin crear capas o abstracciones que no aporten una responsabilidad real.

### Organización por funcionalidad

Cada funcionalidad debe tener una carpeta propia bajo `src/app/features/`. Usa esta estructura cuando aplique. En este proyecto, los contratos se guardan en `modelos/`:

```text
features/{area}/{feature}/
├── pages/
├── components/
├── services/
├── modelos/
└── {feature}.routes.ts
```

Ejemplos de áreas y funcionalidades:

- `features/admin/`: dashboard, products, categories, orders, payments, inventory, customers, users, shipping, settings y blog.
- `features/storefront/`: home, catalog, product-detail, cart, checkout y blog.

No mezcles páginas, componentes, servicios ni modelos en una misma carpeta. Crea solo las carpetas necesarias al implementar código real; no generes módulos completos ni archivos vacíos por anticipado. Las rutas de cada funcionalidad deben ser lazy-loaded.

### Responsabilidades

- `pages/`: componentes de página asociados a rutas; coordinan navegación, secciones y componentes de la página. No concentres aquí formularios, búsquedas, payloads ni operaciones propias de una funcionalidad hija.
- `components/`: componentes exclusivos de la funcionalidad, con su presentación, formularios y comportamiento local. Consumen servicios mediante contratos tipados; no realizan peticiones HTTP.
- `services/`: operaciones y acceso a datos específicos de la funcionalidad. Aquí se encapsulan las llamadas a la API, la coordinación de datos remotos y la conversión entre contratos cuando corresponda.
- `modelos/`: contratos de API y de dominio estrictamente tipados e independientes de la presentación. No declares estos modelos dentro de páginas, componentes o servicios.
- `*.routes.ts`: rutas y navegación de la funcionalidad.
- `core/`: infraestructura singleton y transversal, como configuración, servicios HTTP base, autenticación, guards, interceptors y layouts compartidos.
- `shared/`: elementos visuales reutilizables sin lógica de negocio ni dependencia de funcionalidades.

Los servicios de una funcionalidad deben reutilizar la infraestructura HTTP de `core`; no dupliques clientes ni manejo de respuestas. Un módulo no debe importar detalles internos de otro módulo. Para compartir capacidades, define un contrato o servicio común donde corresponda.

Mantén la separación visible en el árbol de archivos: la página Dashboard coordina la pantalla; las vistas específicas viven en `components/`; el acceso a datos vive en `services/`; y los modelos compartidos por esas capas viven en `modelos/`. Por ejemplo, el registro de pedidos manuales no debe trasladar su búsqueda, envío del pedido ni contratos al `dashboard.page.ts`.

### Componentes globales y Atomic Design

Los componentes globales viven en `src/app/shared/components/`:

- `atoms/`: controles básicos como botones, iconos, etiquetas e inputs.
- `molecules/`: combinaciones pequeñas como campos de formulario y buscadores.
- `organisms/`: estructuras compuestas como tablas, formularios, navegación y encabezados.

Los componentes específicos permanecen en `features/{area}/{feature}/components/`; no los muevas a `shared` solo para reducir duplicación. Aplica Atomic Design a los componentes globales, sin forzarlo en cada funcionalidad.

Los componentes globales deben ser standalone, accesibles, responsive, configurables y tener APIs tipadas y coherentes. Deben reutilizar los tokens de diseño, contemplar los estados que correspondan y permanecer independientes de la lógica comercial. Implementa formularios reutilizables con `ControlValueAccessor` cuando corresponda.

### Separación obligatoria de HTML, TypeScript y SCSS

Cada componente y página debe mantener la vista, la lógica y los estilos en archivos separados. Está prohibido usar `template` o `styles` inline dentro de `@Component`, escribir HTML en `.ts` o usar estilos inline.

- Componentes: `{nombre}.component.ts`, `{nombre}.component.html` y `{nombre}.component.scss`.
- Páginas: `{nombre}.page.ts`, `{nombre}.page.html` y `{nombre}.page.scss`.
- El decorador `@Component` debe usar `templateUrl` y `styleUrl` con rutas relativas a esos archivos.
- Esta regla aplica también a componentes pequeños y a los componentes globales de `shared`.
- Antes de entregar cambios de UI, busca `template:` y `styles:` en los archivos TypeScript modificados y confirma que no se haya introducido marcado o estilos inline.

### Clean Architecture y dependencias

- Presentación: páginas y componentes.
- Aplicación: coordinación de operaciones y casos de uso dentro de la funcionalidad.
- Datos: servicios de funcionalidad y la infraestructura de API en `core`.
- Contratos: modelos tipados propios del módulo; comparte modelos solo cuando sean realmente comunes.

La presentación no debe conocer detalles de transporte ni de persistencia. Evita `any`, dependencias circulares, duplicación y abstracciones innecesarias.

## Convenciones Angular y diseño

- Usa Angular 21, componentes standalone y lazy loading.
- Mantén `strict` y `strictTemplates`; resuelve los errores de tipos en vez de ocultarlos con casts inseguros.
- Usa Signals para estado reactivo cuando aporten claridad; usa Reactive Forms para formularios.
- Centraliza la comunicación HTTP y el manejo del envoltorio, errores, cookies y CSRF en servicios compartidos de `core`.
- Usa SCSS. Centraliza tokens en `src/styles/tokens/` y estilos compartidos en la estructura de `src/styles/`; no repitas colores, radios o sombras arbitrariamente.
- Respeta la identidad visual de Design Lila: lila claro `#F6D7FF`, morado principal `#7E3399`, morado claro `#765FA7`, texto `#1E1E1E`, fondo neutral `#F5F5F5` y blanco `#FFFFFF`.
- No añadas librerías visuales completas ni dependencias sin una justificación técnica. Utiliza la biblioteca propia de componentes.
- Mantén estados de carga, error y vacío claros; incluye accesibilidad, foco visible, teclado y movimiento reducido cuando corresponda.
- Redacta en español claro todos los mensajes visibles para la usuaria, incluidos errores, validaciones y confirmaciones. No muestres mensajes técnicos internos en inglés.
- No desarrolles todas las áreas a la vez. Sigue fases pequeñas y presenta los resultados de una fase antes de avanzar a la siguiente.

## Flujo de trabajo obligatorio

Antes de implementar:

1. Lee este archivo y revisa `CONTEXTO_PROYECTO.md`.
2. Examina la estructura y el código existente del módulo afectado.
3. Identifica la funcionalidad, sus páginas, componentes, servicios, modelos y rutas.
4. Busca componentes, servicios y contratos reutilizables para evitar duplicación.
5. Consulta el README y OpenAPI del backend antes de cualquier integración.
6. Mantén el alcance solicitado; no sustituyas ni reviertas cambios de trabajo existentes.

### Regla obligatoria antes de cada push

Antes de cada `git push` a `main` para subir cambios, incluso si el cambio es solo del backend, ejecuta un build de despliegue nuevo desde `frontend` con el origen de staging:

```powershell
$env:DESIGNLILA_API_ORIGIN = "https://dev.designlila.com"
npm run build:deploy
```

Confirma que el build termine correctamente y que `frontend/deploy/browser/index.csr.html` exista. Incluye en el mismo commit los artefactos generados bajo `frontend/deploy/browser` y `frontend/deploy/3rdpartylicenses.txt`. No hagas push si el build falla.

Al finalizar:

1. Comprueba que cada archivo esté en la carpeta y capa correctas.
2. Ejecuta las pruebas dirigidas y la verificación de compilación aplicable. En `frontend/`, los comandos base son `npm test -- --watch=false` y `npm run build`.
3. Revisa errores de tipos, rutas lazy, estados de UI y restricciones de SEO/despliegue cuando afecten el cambio.
4. Verifica que cada componente o página nuevo use `templateUrl` y `styleUrl`, con HTML y SCSS en archivos separados.
5. Corrige los errores introducidos y resume los cambios y resultados de las pruebas.
6. Actualiza este archivo solo cuando la usuaria apruebe nuevas reglas generales o convenciones.
