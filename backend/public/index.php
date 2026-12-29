<?php

declare(strict_types=1);

$requestPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';

if ($_SERVER['REQUEST_METHOD'] === 'GET' && ($requestPath === '/docs' || $requestPath === '/docs/')) {
    header('Content-Type: text/html; charset=UTF-8');
    header('Cache-Control: no-store');
    header('X-Robots-Tag: noindex, nofollow');
    readfile(__DIR__ . '/docs/index.html');
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET' && $requestPath === '/docs/openapi.json') {
    header('Content-Type: application/json; charset=UTF-8');
    header('Cache-Control: no-store');
    readfile(__DIR__ . '/docs/openapi.json');
    exit;
}

use DesignLila\Config\Env;
use DesignLila\Database\Connection;
use DesignLila\Database\UniqueConstraintConflict;
use DesignLila\Blog\BlogService;
use DesignLila\Catalog\CatalogService;
use DesignLila\Http\ApiRoutes;
use DesignLila\Http\JsonResponse;
use DesignLila\Http\Request;
use DesignLila\Http\Router;
use DesignLila\Seo\SitemapService;
use DesignLila\Support\HttpException;

$autoload = dirname(__DIR__) . '/vendor/autoload.php';

if (is_file($autoload)) {
    require $autoload;
} else {
    spl_autoload_register(static function (string $class): void {
        $prefix = 'DesignLila\\';

        if (!str_starts_with($class, $prefix)) {
            return;
        }

        $file = dirname(__DIR__) . '/src/' . str_replace('\\', '/', substr($class, strlen($prefix))) . '.php';

        if (is_file($file)) {
            require $file;
        }
    });
}

try {
    Env::load(dirname(__DIR__) . '/.env');
    date_default_timezone_set(Env::get('APP_TIMEZONE', 'America/Bogota') ?? 'America/Bogota');

    $router = new Router();
    $serveApplication = static function (): never {
        $html = file_get_contents(__DIR__ . '/index.csr.html');
        if ($html === false) {
            throw new RuntimeException('The client-rendered application shell is unavailable.');
        }

        header('Content-Type: text/html; charset=UTF-8');
        header('Cache-Control: no-store');
        echo $html;
        exit;
    };
    $serveNotFound = static function (): never {
        $html = file_get_contents(__DIR__ . '/404.html');
        if ($html === false) {
            throw new RuntimeException('The not-found page is unavailable.');
        }

        http_response_code(404);
        header('Content-Type: text/html; charset=UTF-8');
        header('X-Robots-Tag: noindex, nofollow');
        header('Cache-Control: no-store');
        echo $html;
        exit;
    };
    $redirect = static function (string $location): never {
        header('Location: ' . $location, true, 301);
        exit;
    };

    $router->get('/sitemap.xml', static function (): never {
        header('Content-Type: application/xml; charset=UTF-8');
        header('Cache-Control: no-store');
        echo SitemapService::xml();
        exit;
    });
    $router->get('/robots.txt', static function (): never {
        header('Content-Type: text/plain; charset=UTF-8');
        header('Cache-Control: no-store');
        echo SitemapService::robotsTxt($_SERVER['HTTP_HOST'] ?? '');
        exit;
    });

    foreach (['/blog', '/categorias', '/tienda'] as $path) {
        $router->get($path, $serveApplication);
    }

    $router->get('/productos/{slug}', static function (array $params) use ($serveApplication, $serveNotFound): never {
        if (!CatalogService::hasActiveProductSlug($params['slug'])) {
            $serveNotFound();
        }

        $serveApplication();
    });
    $router->get('/blog/{slug}', static function (array $params) use ($serveApplication, $serveNotFound): never {
        if (!BlogService::hasPublishedSlug($params['slug'])) {
            $serveNotFound();
        }

        $serveApplication();
    });
    $router->get('/categorias/{slug}', static function (array $params) use ($serveApplication, $serveNotFound): never {
        if (!CatalogService::hasActiveCategorySlug($params['slug'])) {
            $serveNotFound();
        }

        $serveApplication();
    });
    $router->get('/product/{slug}', static function (array $params) use ($redirect, $serveNotFound): never {
        if (!CatalogService::hasActiveProductSlug($params['slug'])) {
            $serveNotFound();
        }

        $redirect('/productos/' . rawurlencode($params['slug']) . '/');
    });
    $router->get('/product-category/{slug}', static function (array $params) use ($redirect, $serveNotFound): never {
        if (!CatalogService::hasActiveCategorySlug($params['slug'])) {
            $serveNotFound();
        }

        $redirect('/categorias/' . rawurlencode($params['slug']) . '/');
    });
    $router->get('/{slug}', static function (array $params) use ($redirect, $serveNotFound): never {
        if (!BlogService::hasPublishedSlug($params['slug'])) {
            $serveNotFound();
        }

        $redirect('/blog/' . rawurlencode($params['slug']) . '/');
    });

    $router->get('/api/v1/health', static function (): never {
        JsonResponse::success([
            'application' => 'Design Lila API',
            'status' => 'ok',
            'php_version' => PHP_VERSION,
        ]);
    });
    $router->get('/api/v1/health/database', static function (): never {
        try {
            $result = Connection::get()->query('SELECT 1')->fetchColumn();

            if ($result !== 1 && $result !== '1') {
                throw new RuntimeException('Unexpected database health check result.');
            }

            JsonResponse::success([
                'database' => 'connected',
                'test' => 'SELECT 1',
            ]);
        } catch (Throwable $exception) {
            error_log('[database health check] ' . $exception);
            JsonResponse::error('Database connection failed.', 503);
        }
    });
    ApiRoutes::register($router);
    $router->dispatch(Request::method(), Request::path());
} catch (HttpException $exception) {
    JsonResponse::error($exception->getMessage(), $exception->status(), $exception->details());
} catch (JsonException|InvalidArgumentException $exception) {
    JsonResponse::error($exception->getMessage(), 422);
} catch (PDOException $exception) {
    error_log((string) $exception);
    if ((string) $exception->getCode() === '23000') {
        $conflictMessage = UniqueConstraintConflict::message(Connection::get(), $exception);
        if ($conflictMessage !== null) {
            JsonResponse::error($conflictMessage, 409);
        }
        JsonResponse::error('The requested change conflicts with existing data.', 409);
    }
    JsonResponse::error('Database operation failed.', 500);
} catch (Throwable $exception) {
    error_log((string) $exception);
    JsonResponse::error('Internal server error.', 500);
}
