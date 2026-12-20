<?php

declare(strict_types=1);

namespace DesignLila\Http;

use DesignLila\Admin\AdminService;
use DesignLila\Auth\AdminAuth;
use DesignLila\Auth\Session;
use DesignLila\Blog\BlogService;
use DesignLila\Catalog\CatalogService;
use DesignLila\Catalog\DigitalFileService;
use DesignLila\Catalog\QuantityDiscountService;
use DesignLila\Media\ImageStorageService;
use DesignLila\Orders\CommerceService;
use DesignLila\Orders\DigitalDownloadsService;
use DesignLila\Shipping\ShippingRateService;
use DesignLila\Support\HttpException;
use DesignLila\Support\Input;

final class ApiRoutes
{
    public static function register(Router $router): void
    {
        $authorize = static function (string $permission): array {
            if (in_array(Request::method(), ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
                Session::verifyCsrf();
            }

            return AdminAuth::requirePermission($permission);
        };

        $router->get('/api/v1/auth/csrf', static function (): never {
            JsonResponse::success(['token' => Session::csrfToken()]);
        });

        $router->post('/api/v1/auth/setup', static function (): never {
            JsonResponse::success(AdminAuth::setupFirstAdmin(Request::json()), 201);
        });

        $router->post('/api/v1/auth/login', static function (): never {
            Session::verifyCsrf();
            $user = AdminAuth::login(Request::json());
            JsonResponse::success(['user' => $user, 'csrf_token' => Session::csrfToken()]);
        });

        $router->get('/api/v1/auth/me', static function (): never {
            JsonResponse::success(['user' => AdminAuth::currentUser(), 'csrf_token' => Session::csrfToken()]);
        });

        $router->post('/api/v1/auth/logout', static function (): never {
            Session::verifyCsrf();
            Session::destroy();
            JsonResponse::success(['logged_out' => true]);
        });

        $router->get('/api/v1/config', static function (): never {
            JsonResponse::success(AdminService::publicSettings());
        });

        $router->get('/api/v1/shipping-rates', static function (): never {
            JsonResponse::success(ShippingRateService::publicRates());
        });

        $router->get('/api/v1/categories', static function (): never {
            JsonResponse::success(CatalogService::listCategories());
        });

        $router->get('/api/v1/products', static function (): never {
            JsonResponse::success(CatalogService::listProducts(Request::query()));
        });

        $router->get('/api/v1/products/{slug}', static function (array $params): never {
            JsonResponse::success(CatalogService::getProduct($params['slug']));
        });

        $router->get('/api/v1/blog', static function (): never {
            JsonResponse::success(BlogService::listPosts(Request::query()));
        });

        $router->get('/api/v1/blog/{slug}', static function (array $params): never {
            JsonResponse::success(BlogService::getPostBySlug($params['slug']));
        });

        $router->get('/api/v1/orders/{reference}/status', static function (array $params): never {
            JsonResponse::success(CommerceService::getPublicOrderStatus($params['reference']));
        });

        $router->post('/api/v1/orders/checkout', static function (): never {
            $input = Request::input();
            $orderJson = $input['order'] ?? null;
            if (!is_string($orderJson) || trim($orderJson) === '') {
                throw new HttpException('Order details are required.', 422);
            }
            $order = json_decode($orderJson, true, 512, JSON_THROW_ON_ERROR);
            if (!is_array($order)) {
                throw new HttpException('Order details must be a JSON object.', 422);
            }
            JsonResponse::success(
                CommerceService::createGuestCheckout($order, $input, Request::file('receipt')),
                201,
            );
        });

        $router->post('/api/v1/payments/report', static function (): never {
            JsonResponse::success(CommerceService::reportPayment(Request::input(), Request::file('receipt')), 201);
        });

        $router->get('/api/v1/digital-downloads/{token}', static function (array $params): never {
            DigitalDownloadsService::stream($params['token']);
        });

        $router->get('/api/v1/media/images/{filename}', static function (array $params): never {
            ImageStorageService::stream($params['filename']);
        });

        $router->post('/api/v1/admin/media/images', static function (): never {
            Session::verifyCsrf();
            $user = AdminAuth::currentUser();
            $imagePermissions = [
                'categorias.gestionar',
                'productos.crear',
                'productos.editar',
                'blog.gestionar',
                'configuracion.gestionar',
            ];
            if (array_intersect($imagePermissions, $user['permissions']) === []) {
                throw new HttpException('Permission denied.', 403);
            }

            JsonResponse::success(ImageStorageService::upload(Request::files('files')), 201);
        });

        $router->get('/api/v1/admin/categories', static function () use ($authorize): never {
            $authorize('categorias.gestionar');
            JsonResponse::success(CatalogService::listCategories(true));
        });

        $router->post('/api/v1/admin/categories', static function () use ($authorize): never {
            $authorize('categorias.gestionar');
            JsonResponse::success(CatalogService::saveCategory(Request::json()), 201);
        });

        $router->put('/api/v1/admin/categories/{id}', static function (array $params) use ($authorize): never {
            $authorize('categorias.gestionar');
            JsonResponse::success(CatalogService::saveCategory(Request::json(), self::routeId($params)));
        });

        $router->patch('/api/v1/admin/categories/{id}', static function (array $params) use ($authorize): never {
            $authorize('categorias.gestionar');
            JsonResponse::success(CatalogService::patchCategory(Request::json(), self::routeId($params)));
        });

        $router->get('/api/v1/admin/products', static function () use ($authorize): never {
            $authorize('productos.ver');
            JsonResponse::success(CatalogService::listProducts(Request::query(), true, true));
        });

        $router->get('/api/v1/admin/quantity-discounts', static function () use ($authorize): never {
            $authorize('productos.editar');
            JsonResponse::success(CatalogService::listProducts(Request::query(), true, true));
        });

        $router->put('/api/v1/admin/products/{id}/quantity-discount', static function (array $params) use ($authorize): never {
            $authorize('productos.editar');
            JsonResponse::success(
                QuantityDiscountService::save(self::routeId($params), Request::json()),
            );
        });

        $router->delete('/api/v1/admin/products/{id}/quantity-discount', static function (array $params) use ($authorize): never {
            $authorize('productos.editar');
            JsonResponse::success(QuantityDiscountService::delete(self::routeId($params)));
        });

        $router->get('/api/v1/admin/products/{id}', static function (array $params) use ($authorize): never {
            $authorize('productos.ver');
            JsonResponse::success(CatalogService::getAdminProduct(self::routeId($params)));
        });

        $router->patch('/api/v1/admin/products/{id}/status', static function (array $params) use ($authorize): never {
            $authorize('productos.editar');
            JsonResponse::success(CatalogService::setProductActive(
                self::routeId($params),
                Request::json(),
            ));
        });

        $router->get('/api/v1/admin/products/{id}/digital-files', static function (array $params) use ($authorize): never {
            $authorize('productos.ver');
            JsonResponse::success(DigitalFileService::listForProduct(self::routeId($params)));
        });

        $router->post('/api/v1/admin/products/{id}/digital-files', static function (array $params) use ($authorize): never {
            $authorize('productos.editar');
            JsonResponse::success(
                DigitalFileService::upload(
                    self::routeId($params),
                    Request::input(),
                    Request::file('file'),
                ),
                201,
            );
        });

        $router->patch('/api/v1/admin/products/{id}/digital-files/{fileId}', static function (array $params) use ($authorize): never {
            $authorize('productos.editar');
            DigitalFileService::setActive(
                self::routeId($params),
                self::routeId($params, 'fileId'),
                Input::boolean(Request::json(), 'active'),
            );
            JsonResponse::success(['updated' => true]);
        });

        $router->post('/api/v1/admin/products', static function () use ($authorize): never {
            $user = $authorize('productos.crear');
            JsonResponse::success(CatalogService::saveProduct(Request::json(), (int) $user['id']), 201);
        });

        $router->put('/api/v1/admin/products/{id}', static function (array $params) use ($authorize): never {
            $user = $authorize('productos.editar');
            JsonResponse::success(CatalogService::saveProduct(Request::json(), (int) $user['id'], self::routeId($params)));
        });

        $router->delete('/api/v1/admin/products/{id}', static function (array $params) use ($authorize): never {
            $authorize('productos.eliminar');
            CatalogService::deactivateProduct(self::routeId($params));
            JsonResponse::success(['deactivated' => true]);
        });

        $router->get('/api/v1/admin/blog', static function () use ($authorize): never {
            $authorize('blog.gestionar');
            JsonResponse::success(BlogService::listPosts(Request::query(), true));
        });

        $router->get('/api/v1/admin/blog/{id}', static function (array $params) use ($authorize): never {
            $authorize('blog.gestionar');
            JsonResponse::success(BlogService::getAdminPost(self::routeId($params)));
        });

        $router->post('/api/v1/admin/blog', static function () use ($authorize): never {
            $user = $authorize('blog.gestionar');
            JsonResponse::success(BlogService::savePost(Request::json(), (int) $user['id']), 201);
        });

        $router->put('/api/v1/admin/blog/{id}', static function (array $params) use ($authorize): never {
            $user = $authorize('blog.gestionar');
            JsonResponse::success(
                BlogService::savePost(Request::json(), (int) $user['id'], self::routeId($params))
            );
        });

        $router->delete('/api/v1/admin/blog/{id}', static function (array $params) use ($authorize): never {
            $authorize('blog.gestionar');
            BlogService::deletePost(self::routeId($params));
            JsonResponse::success(['deleted' => true]);
        });

        $router->get('/api/v1/admin/orders', static function () use ($authorize): never {
            $authorize('pedidos.ver');
            JsonResponse::success(CommerceService::listOrders(Request::query()));
        });

        $router->post('/api/v1/admin/orders', static function () use ($authorize): never {
            $user = $authorize('pedidos.gestionar');
            JsonResponse::success(CommerceService::createManualOrder(Request::json(), (int) $user['id']), 201);
        });

        $router->get('/api/v1/admin/orders/{id}', static function (array $params) use ($authorize): never {
            $authorize('pedidos.ver');
            JsonResponse::success(CommerceService::getOrder(self::routeId($params)));
        });

        $router->patch('/api/v1/admin/orders/{id}/schedule', static function (array $params) use ($authorize): never {
            $authorize('pedidos.gestionar');
            CommerceService::updateScheduledDeliveryDate(self::routeId($params), Request::json());
            JsonResponse::success(['updated' => true]);
        });

        $router->post('/api/v1/admin/orders/{id}/status', static function (array $params) use ($authorize): never {
            $user = $authorize('pedidos.gestionar');
            $input = Request::json();
            $status = Input::string($input, 'status', 30);
            $comment = Input::string($input, 'comment', 65535, false);
            CommerceService::changeOrderStatus(self::routeId($params), (int) $user['id'], $status, $comment);
            JsonResponse::success(['updated' => true]);
        });

        $router->post('/api/v1/admin/orders/{id}/digital-delivery/resend', static function (array $params) use ($authorize): never {
            $authorize('pedidos.gestionar');
            DigitalDownloadsService::resendForOrder(self::routeId($params));
            JsonResponse::success(['digital_delivery' => 'sent']);
        });

        $router->get('/api/v1/admin/payments', static function () use ($authorize): never {
            $authorize('pagos.validar');
            JsonResponse::success(CommerceService::listPayments(Request::query()));
        });

        $router->post('/api/v1/admin/payments/{id}/approve', static function (array $params) use ($authorize): never {
            $user = $authorize('pagos.validar');
            $result = CommerceService::reviewPayment(
                self::routeId($params),
                (int) $user['id'],
                true,
                Input::string(Request::json(), 'comment', 65535, false),
            );
            JsonResponse::success($result);
        });

        $router->post('/api/v1/admin/payments/{id}/reject', static function (array $params) use ($authorize): never {
            $user = $authorize('pagos.validar');
            $result = CommerceService::reviewPayment(
                self::routeId($params),
                (int) $user['id'],
                false,
                Input::string(Request::json(), 'comment', 65535, false),
            );
            JsonResponse::success($result);
        });

        $router->get('/api/v1/admin/payments/{id}/receipt', static function (array $params) use ($authorize): never {
            $authorize('pagos.validar');
            $receipt = CommerceService::paymentReceipt(self::routeId($params));
            header('Content-Type: ' . $receipt['mime']);
            header('Content-Disposition: inline; filename="comprobante.' . $receipt['extension'] . '"');
            header('Content-Length: ' . (string) strlen($receipt['content']));
            header('X-Content-Type-Options: nosniff');
            header('Cache-Control: no-store');
            echo $receipt['content'];
            exit;
        });

        $router->patch('/api/v1/admin/orders/{id}/shipping', static function (array $params) use ($authorize): never {
            $user = $authorize('envios.gestionar');
            CommerceService::updateShipping(
                self::routeId($params),
                (int) $user['id'],
                Request::json(),
            );
            JsonResponse::success(['updated' => true]);
        });

        $router->get('/api/v1/admin/shipments', static function () use ($authorize): never {
            $authorize('envios.gestionar');
            JsonResponse::success(AdminService::shipments(Request::query()));
        });

        $router->get('/api/v1/admin/customers', static function () use ($authorize): never {
            $authorize('clientes.ver');
            JsonResponse::success(AdminService::customers(Request::query()));
        });

        $router->get('/api/v1/admin/inventory', static function () use ($authorize): never {
            $authorize('inventario.gestionar');
            JsonResponse::success(AdminService::inventory(Request::query()));
        });

        $router->get('/api/v1/admin/inventory/movements', static function () use ($authorize): never {
            $authorize('inventario.gestionar');
            JsonResponse::success(AdminService::movements(Request::query()));
        });

        $router->post('/api/v1/admin/inventory/adjustments', static function () use ($authorize): never {
            $user = $authorize('inventario.ajustar');
            JsonResponse::success(AdminService::adjustInventory(Request::json(), (int) $user['id']), 201);
        });

        $router->get('/api/v1/admin/settings', static function () use ($authorize): never {
            $authorize('configuracion.gestionar');
            JsonResponse::success(AdminService::settings());
        });

        $router->put('/api/v1/admin/settings', static function () use ($authorize): never {
            $authorize('configuracion.gestionar');
            AdminService::saveSetting(Request::json());
            JsonResponse::success(['updated' => true]);
        });

        $router->get('/api/v1/admin/shipping-rates', static function () use ($authorize): never {
            $authorize('configuracion.gestionar');
            JsonResponse::success(ShippingRateService::adminRates());
        });

        $router->post('/api/v1/admin/shipping-rates', static function () use ($authorize): never {
            $authorize('configuracion.gestionar');
            JsonResponse::success(ShippingRateService::save(Request::json()), 201);
        });

        $router->put('/api/v1/admin/shipping-rates/{id}', static function (array $params) use ($authorize): never {
            $authorize('configuracion.gestionar');
            JsonResponse::success(
                ShippingRateService::save(Request::json(), self::routeId($params)),
            );
        });

        $router->patch('/api/v1/admin/shipping-rates/{id}', static function (array $params) use ($authorize): never {
            $authorize('configuracion.gestionar');
            JsonResponse::success(
                ShippingRateService::cambiarEstado(
                    self::routeId($params),
                    Request::json(),
                ),
            );
        });

        $router->get('/api/v1/admin/metrics', static function () use ($authorize): never {
            $authorize('metricas.ver');
            JsonResponse::success(AdminService::metrics());
        });

        $router->get('/api/v1/admin/metrics/top-products', static function () use ($authorize): never {
            $authorize('metricas.ver');
            JsonResponse::success(AdminService::topSellingProducts());
        });

        $router->get('/api/v1/admin/metrics/sales', static function () use ($authorize): never {
            $authorize('metricas.ver');
            JsonResponse::success(AdminService::salesByApprovalDate(Request::query()));
        });

        $router->get('/api/v1/admin/metrics/payment-methods', static function () use ($authorize): never {
            $authorize('metricas.ver');
            JsonResponse::success(AdminService::paymentMethodsByApprovalDate(Request::query()));
        });

        $router->get('/api/v1/admin/roles', static function () use ($authorize): never {
            $authorize('usuarios.gestionar');
            JsonResponse::success(AdminService::roles());
        });

        $router->get('/api/v1/admin/users', static function () use ($authorize): never {
            $authorize('usuarios.gestionar');
            JsonResponse::success(AdminService::users());
        });

        $router->post('/api/v1/admin/users', static function () use ($authorize): never {
            $user = $authorize('usuarios.gestionar');
            JsonResponse::success(AdminService::saveUser(Request::json(), (int) $user['id']), 201);
        });

        $router->put('/api/v1/admin/users/{id}', static function (array $params) use ($authorize): never {
            $user = $authorize('usuarios.gestionar');
            JsonResponse::success(AdminService::saveUser(Request::json(), (int) $user['id'], self::routeId($params)));
        });
    }

    /** @param array<string, string> $params */
    private static function routeId(array $params, string $key = 'id'): int
    {
        $id = filter_var($params[$key] ?? null, FILTER_VALIDATE_INT);
        if ($id === false || $id < 1) {
            throw new HttpException('Invalid route identifier.', 422);
        }

        return (int) $id;
    }
}
