<?php

declare(strict_types=1);

$requestPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$publicRoot = defined('DESIGNLILA_PUBLIC_ROOT') ? DESIGNLILA_PUBLIC_ROOT : __DIR__;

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
use DesignLila\Seo\LegacyProductRedirects;
use DesignLila\Seo\SeoHtmlService;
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
    $serveApplication = static function (array $seoMetadata = []) use ($publicRoot): never {
        $html = file_get_contents($publicRoot . '/index.csr.html');
        if ($html === false) {
            throw new RuntimeException('The client-rendered application shell is unavailable.');
        }
        if ($seoMetadata !== []) {
            $html = SeoHtmlService::apply($html, $seoMetadata);
        }

        header('Content-Type: text/html; charset=UTF-8');
        header('Cache-Control: no-store');
        echo $html;
        exit;
    };
    $serveNotFound = static function () use ($publicRoot): never {
        $html = file_get_contents($publicRoot . '/404.html');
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

    $router->get('/', static function () use ($serveApplication): never {
        $serveApplication(SeoHtmlService::home());
    });
    $router->get('/blog', static function () use ($serveApplication): never {
        $serveApplication(SeoHtmlService::page(
            '/blog',
            'Blog | Design Lila',
            'Ideas, novedades y recomendaciones de productos personalizados de Design Lila.',
        ));
    });
    $router->get('/categorias', static function () use ($serveApplication): never {
        $serveApplication(SeoHtmlService::page(
            '/categorias',
            'Categorías | Design Lila',
            'Explora las categorías de productos personalizados de Design Lila.',
        ));
    });
    $router->get('/tienda', static function () use ($serveApplication): never {
        $serveApplication(SeoHtmlService::page(
            '/tienda',
            'Tienda | Design Lila',
            'Compra productos personalizados en la tienda virtual de Design Lila.',
        ));
    });

    $router->get('/productos/{slug}', static function (array $params) use ($serveApplication, $serveNotFound): never {
        try {
            $product = CatalogService::getProduct($params['slug']);
        } catch (HttpException $exception) {
            if ($exception->status() === 404) {
                $serveNotFound();
            }
            throw $exception;
        }

        $serveApplication(SeoHtmlService::product($product));
    });
    $router->get('/blog/{slug}', static function (array $params) use ($serveApplication, $serveNotFound): never {
        try {
            $article = BlogService::getPostBySlug($params['slug']);
        } catch (HttpException $exception) {
            if ($exception->status() === 404) {
                $serveNotFound();
            }
            throw $exception;
        }

        $serveApplication(SeoHtmlService::article($article));
    });
    $router->get('/categorias/{slug}', static function (array $params) use ($serveApplication, $serveNotFound): never {
        $category = null;
        foreach (CatalogService::listCategories() as $candidate) {
            if (($candidate['slug'] ?? null) === $params['slug']) {
                $category = $candidate;
                break;
            }
        }
        if ($category === null) {
            $serveNotFound();
        }

        $serveApplication(SeoHtmlService::category($category));
    });
    $router->get('/product/{slug}', static function (array $params) use ($redirect, $serveNotFound): never {
        $targetSlug = LegacyProductRedirects::targetProductSlug($params['slug']);
        if (!CatalogService::hasActiveProductSlug($targetSlug)) {
            $serveNotFound();
        }

        $redirect('/productos/' . rawurlencode($targetSlug) . '/');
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
