# Arquitectura inicial

La aplicación mantiene Angular standalone y separa el código por funcionalidad. Las rutas públicas y administrativas se cargan de forma diferida desde `src/app/app.routes.ts`. El panel incluye el inicio de sesión protegido por sesión/CSRF y el Dashboard; el resto de páginas se incorporará por fases.

```text
src/
├── app/
│   ├── core/                 # Infraestructura singleton y configuración global
│   │   ├── api/
│   │   ├── auth/
│   │   ├── config/
│   │   ├── guards/
│   │   ├── interceptors/
│   │   ├── layouts/
│   │   └── services/
│   ├── features/             # Cada módulo mantiene sus páginas, componentes, servicios y modelos
│   │   ├── admin/
│   │   │   ├── components/
│   │   │   │   └── admin-shell/
│   │   │   ├── dashboard/
│   │   │   │   ├── pages/
│   │   │   │   ├── components/
│   │   │   │   ├── services/
│   │   │   │   ├── modelos/
│   │   │   │   └── dashboard.routes.ts
│   │   │   └── login/
│   │   │       ├── pages/
│   │   │       └── login.routes.ts
│   │   └── storefront/
│   │       └── home/
│   │           ├── pages/
│   │           └── home.routes.ts
│   └── shared/               # Presentación reutilizable sin lógica de negocio
│       ├── components/
│       │   ├── atoms/
│       │   ├── molecules/
│       │   └── organisms/
│       ├── directives/
│       ├── pipes/
│       └── utils/
└── styles/
    ├── abstracts/
    ├── base/
    ├── themes/
    └── tokens/
```

Cada funcionalidad completa seguirá el patrón `pages/`, `components/`, `services/`, `modelos/` y `feature.routes.ts` según sus necesidades. Los directorios se crean al incorporar código real; no se generan archivos vacíos por anticipado. Los componentes compartidos usarán Atomic Design, y los componentes específicos permanecerán dentro de su funcionalidad.

Mantén responsabilidades separadas: las páginas coordinan la pantalla y sus componentes; los componentes contienen presentación y comportamiento local; los servicios encapsulan las operaciones y el acceso a la API; y `modelos/` contiene los contratos tipados de dominio y API. No declares modelos de dominio o API dentro de componentes, páginas o servicios, ni pongas peticiones HTTP en las capas de presentación. El Dashboard no debe absorber la lógica de una funcionalidad específica, como pedidos manuales.

## Límites

- `core` contendrá infraestructura compartida; no guardará componentes específicos de una funcionalidad.
- `features` contendrá casos de uso y páginas de tienda o administración.
- `shared` contendrá controles de presentación reutilizables e independientes del negocio.
- `styles/tokens/` centraliza la paleta Design Lila y los tokens de diseño; `shared/components/` contiene los controles visuales globales.
- Las llamadas a datos se realizan exclusivamente mediante la API PHP. El login administrativo usa la sesión por cookie HttpOnly y CSRF; el resto de las integraciones se incorporará por funcionalidad.
- La salida es estática para cPanel (`deploy/browser`) y lleva `noindex, nofollow`.
- Las rutas administrativas, excepto `/admin/login`, validan la sesión mediante un guard; las operaciones protegidas requieren respetar la autenticación y CSRF del backend.
- Las reglas permanentes de arquitectura y desarrollo están en [`AGENTS.md`](../AGENTS.md).
