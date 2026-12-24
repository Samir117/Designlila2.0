<?php

declare(strict_types=1);

namespace DesignLila\Catalog;

use DesignLila\Database\Connection;
use DesignLila\Media\ImageStorageService;
use DesignLila\Support\HttpException;
use DesignLila\Support\Input;
use PDO;

final class CatalogService
{
    /** @return array<string, mixed> */
    public static function listCategories(bool $includeDisabled = false): array
    {
        $sql = 'SELECT id, categoria_padre_id, nombre, slug, descripcion, imagen, meta_title,
                       meta_description, estado, orden
                FROM categorias';
        if (!$includeDisabled) {
            $sql .= ' WHERE estado = 1';
        }
        $sql .= ' ORDER BY orden, nombre';

        return Connection::get()->query($sql)->fetchAll();
    }

    /** @return list<string> */
    public static function listActiveCategorySlugs(): array
    {
        $slugs = Connection::get()
            ->query('SELECT slug FROM categorias WHERE estado = 1 ORDER BY orden, nombre')
            ->fetchAll(PDO::FETCH_COLUMN);

        return array_map(static fn (mixed $slug): string => (string) $slug, $slugs);
    }

    public static function hasActiveCategorySlug(string $slug): bool
    {
        $statement = Connection::get()->prepare(
            'SELECT 1 FROM categorias WHERE slug = :slug AND estado = 1 LIMIT 1'
        );
        $statement->execute(['slug' => $slug]);

        return $statement->fetchColumn() !== false;
    }

    /** @return list<string> */
    public static function listActiveProductSlugs(): array
    {
        $slugs = Connection::get()
            ->query('SELECT slug FROM productos WHERE estado = 1 ORDER BY id')
            ->fetchAll(PDO::FETCH_COLUMN);

        return array_map(static fn (mixed $slug): string => (string) $slug, $slugs);
    }

    public static function hasActiveProductSlug(string $slug): bool
    {
        $statement = Connection::get()->prepare(
            'SELECT 1 FROM productos WHERE slug = :slug AND estado = 1 LIMIT 1'
        );
        $statement->execute(['slug' => $slug]);

        return $statement->fetchColumn() !== false;
    }

    /** @return array<string, mixed> */
    public static function listProducts(
        array $query,
        bool $includeDisabled = false,
        bool $includeInventory = false,
    ): array
    {
        $page = self::queryInteger($query['page'] ?? null, 1, 100000);
        $perPage = self::queryInteger($query['per_page'] ?? null, 20, 100);
        $conditions = [];
        $parameters = [];

        if (!$includeDisabled) {
            $conditions[] = 'p.estado = 1';
        }
        if (isset($query['category']) && $query['category'] !== '') {
            $conditions[] = 'EXISTS (
                SELECT 1 FROM producto_categoria pc
                JOIN categorias cf ON cf.id = pc.categoria_id
                WHERE pc.producto_id = p.id AND cf.slug = :category
            )';
            $parameters['category'] = $query['category'];
        }
        if (isset($query['search']) && $query['search'] !== '') {
            $conditions[] = '(p.nombre LIKE :search_name OR p.sku LIKE :search_sku OR p.descripcion_corta LIKE :search_description)';
            $search = '%' . mb_substr($query['search'], 0, 100) . '%';
            $parameters['search_name'] = $search;
            $parameters['search_sku'] = $search;
            $parameters['search_description'] = $search;
        }
        if (isset($query['featured']) && $query['featured'] === '1') {
            $conditions[] = 'p.destacado = 1';
        }
        if (($query['discounted_only'] ?? null) === '1') {
            $conditions[] = 'dpc.producto_id IS NOT NULL';
        }

        $where = $conditions === [] ? '' : ' WHERE ' . implode(' AND ', $conditions);
        $sorts = [
            'newest' => 'p.created_at DESC, p.id DESC',
            'name' => 'p.nombre ASC, p.id ASC',
            'price_asc' => 'COALESCE(p.precio_oferta, p.precio) ASC, p.id ASC',
            'price_desc' => 'COALESCE(p.precio_oferta, p.precio) DESC, p.id DESC',
        ];
        $sort = $sorts[$query['sort'] ?? 'newest'] ?? $sorts['newest'];
        $pdo = Connection::get();
        $count = $pdo->prepare(
            "SELECT COUNT(*)
             FROM productos p
             LEFT JOIN categorias c ON c.id = p.categoria_id
             LEFT JOIN producto_descuentos_cantidad dpc ON dpc.producto_id = p.id{$where}"
        );
        $count->execute($parameters);
        $total = (int) $count->fetchColumn();

        $inventoryColumns = $includeInventory ? ', p.stock, p.stock_minimo, p.estado' : '';
        $sql = "SELECT p.id, p.categoria_id, c.nombre AS categoria, p.sku, p.nombre, p.slug,
                       p.descripcion, p.descripcion_corta, p.precio, p.precio_oferta,
                       p.controlar_stock, p.peso, p.meta_title, p.meta_description,
                       p.destacado, p.modo_inventario, p.tipo_entrega, p.created_at,
                       dpc.porcentaje AS descuento_cantidad_porcentaje,
                       dpc.cantidad_minima AS descuento_cantidad_minima{$inventoryColumns},
                       CASE WHEN p.controlar_stock = 0 THEN 1
                            WHEN p.modo_inventario = 'simple' THEN (p.stock > 0)
                            ELSE EXISTS (
                                SELECT 1 FROM producto_variantes pv_stock
                                WHERE pv_stock.producto_id = p.id AND pv_stock.estado = 1 AND pv_stock.stock > 0
                            )
                       END AS in_stock,
                       (SELECT i.ruta FROM producto_imagenes i
                        WHERE i.producto_id = p.id ORDER BY i.es_principal DESC, i.orden, i.id LIMIT 1) AS imagen
                FROM productos p
                LEFT JOIN categorias c ON c.id = p.categoria_id
                LEFT JOIN producto_descuentos_cantidad dpc ON dpc.producto_id = p.id
                {$where}
                ORDER BY {$sort}
                LIMIT {$perPage} OFFSET " . (($page - 1) * $perPage);
        $statement = $pdo->prepare($sql);
        $statement->execute($parameters);
        $products = array_map(
            static fn (array $product): array => self::attachQuantityDiscount($product),
            $statement->fetchAll(),
        );

        $products = self::attachCategories($products, $includeDisabled);

        return [
            'items' => $products,
            'pagination' => ['page' => $page, 'per_page' => $perPage, 'total' => $total],
        ];
    }

    /** @return array<string, mixed> */
    public static function getProduct(string $slug, bool $includeDisabled = false): array
    {
        $sql = 'SELECT p.id, p.categoria_id, c.nombre AS categoria, p.sku, p.nombre, p.slug,
                       p.descripcion, p.descripcion_corta, p.precio, p.precio_oferta,
                       p.controlar_stock, p.peso, p.meta_title, p.meta_description,
                       p.destacado, p.modo_inventario, p.tipo_entrega, p.created_at,
                       dpc.porcentaje AS descuento_cantidad_porcentaje,
                       dpc.cantidad_minima AS descuento_cantidad_minima,
                       CASE WHEN p.controlar_stock = 0 THEN NULL ELSE p.stock END AS stock,
                       CASE WHEN p.controlar_stock = 0 THEN 1
                            WHEN p.modo_inventario = \'simple\' THEN (p.stock > 0)
                            ELSE EXISTS (
                                SELECT 1 FROM producto_variantes pv_stock
                                WHERE pv_stock.producto_id = p.id AND pv_stock.estado = 1 AND pv_stock.stock > 0
                            )
                       END AS in_stock
                FROM productos p
                LEFT JOIN categorias c ON c.id = p.categoria_id
                LEFT JOIN producto_descuentos_cantidad dpc ON dpc.producto_id = p.id
                WHERE p.slug = :slug';
        if (!$includeDisabled) {
            $sql .= ' AND p.estado = 1';
        }

        $statement = Connection::get()->prepare($sql . ' LIMIT 1');
        $statement->execute(['slug' => $slug]);
        $product = $statement->fetch();

        if (!is_array($product)) {
            throw new HttpException('Product not found.', 404);
        }
        $product = self::attachQuantityDiscount($product);
        $product = self::attachCategories([$product], $includeDisabled)[0];

        $images = Connection::get()->prepare(
            'SELECT id, ruta, texto_alternativo, es_principal, orden
             FROM producto_imagenes WHERE producto_id = :id ORDER BY es_principal DESC, orden, id'
        );
        $images->execute(['id' => $product['id']]);
        $product['images'] = $images->fetchAll();

        if ($product['modo_inventario'] === 'variantes') {
            $variants = Connection::get()->prepare(
                'SELECT pv.id, pv.sku, pv.nombre, pv.atributos, pv.precio,
                        CASE WHEN p.controlar_stock = 0 THEN NULL ELSE pv.stock END AS stock,
                        CASE WHEN p.controlar_stock = 0 OR pv.stock > 0 THEN 1 ELSE 0 END AS in_stock
                 FROM producto_variantes pv
                 JOIN productos p ON p.id = pv.producto_id
                 WHERE pv.producto_id = :id AND pv.estado = 1
                 ORDER BY pv.id'
            );
            $variants->execute(['id' => $product['id']]);
            $product['variants'] = self::decodeVariantAttributes($variants->fetchAll());
        } else {
            $product['variants'] = [];
        }

        return $product;
    }

    /** @param array<string, mixed> $product
     *  @return array<string, mixed>
     */
    private static function attachQuantityDiscount(array $product): array
    {
        $percentage = $product['descuento_cantidad_porcentaje'] ?? null;
        $minimumQuantity = $product['descuento_cantidad_minima'] ?? null;
        $product['descuento_cantidad'] = $percentage === null || $minimumQuantity === null
            ? null
            : [
                'porcentaje' => (string) $percentage,
                'cantidad_minima' => (int) $minimumQuantity,
            ];
        unset($product['descuento_cantidad_porcentaje'], $product['descuento_cantidad_minima']);

        return $product;
    }

    /** @return array<string, mixed> */
    public static function saveCategory(array $input, ?int $id = null, bool $allowStateChange = false): array
    {
        $name = Input::string($input, 'name', 150);
        $slug = self::slug(Input::string($input, 'slug', 180));
        $description = Input::string($input, 'description', 65535, false);
        $image = self::imagePath(Input::string($input, 'image', 2048, false));
        $metaTitle = Input::string($input, 'meta_title', 255, false);
        $metaDescription = Input::string($input, 'meta_description', 320, false);
        $order = Input::integer($input + ['order' => 0], 'order', -2147483648, 2147483647);
        $parentId = null;
        if (isset($input['parent_id']) && $input['parent_id'] !== '') {
            $parentId = Input::id($input, 'parent_id');
            if ($id === $parentId) {
                throw new HttpException('A category cannot be its own parent.', 422);
            }
            $parent = Connection::get()->prepare('SELECT id FROM categorias WHERE id = :id AND estado = 1');
            $parent->execute(['id' => $parentId]);
            if ($parent->fetchColumn() === false) {
                throw new HttpException('Parent category is not available.', 422);
            }
        }

        $pdo = Connection::get();
        $isActive = true;
        if ($id !== null) {
            $currentCategory = $pdo->prepare('SELECT estado FROM categorias WHERE id = :id');
            $currentCategory->execute(['id' => $id]);
            $currentState = $currentCategory->fetchColumn();
            if ($currentState === false) {
                throw new HttpException('Category not found.', 404);
            }
            $isActive = $allowStateChange
                ? Input::boolean($input, 'active', (int) $currentState === 1)
                : (int) $currentState === 1;
        }

        if ($id === null) {
            $statement = $pdo->prepare(
                'INSERT INTO categorias
                 (categoria_padre_id, nombre, slug, descripcion, imagen, meta_title, meta_description, estado, orden)
                 VALUES (:parent_id, :name, :slug, :description, :image, :meta_title, :meta_description, 1, :sort_order)'
            );
            $statement->execute([
                'parent_id' => $parentId, 'name' => $name, 'slug' => $slug, 'description' => $description,
                'image' => $image, 'meta_title' => $metaTitle, 'meta_description' => $metaDescription, 'sort_order' => $order,
            ]);
            $id = (int) $pdo->lastInsertId();
        } else {
            $statement = $pdo->prepare(
                'UPDATE categorias SET categoria_padre_id = :parent_id, nombre = :name, slug = :slug,
                 descripcion = :description, imagen = :image, meta_title = :meta_title,
                 meta_description = :meta_description, estado = :active, orden = :sort_order WHERE id = :id'
            );
            $statement->execute([
                'parent_id' => $parentId, 'name' => $name, 'slug' => $slug, 'description' => $description,
                'image' => $image, 'meta_title' => $metaTitle, 'meta_description' => $metaDescription,
                'active' => (int) $isActive, 'sort_order' => $order, 'id' => $id,
            ]);
            self::requireAffectedOrExisting($statement->rowCount(), 'categorias', $id);
        }

        return self::getCategory($id);
    }

    /** @param array<string, mixed> $input
     *  @return array<string, mixed>
     */
    public static function patchCategory(array $input, int $id): array
    {
        $current = self::getCategory($id);
        $existingValues = [
            'name' => $current['nombre'],
            'slug' => $current['slug'],
            'parent_id' => $current['categoria_padre_id'],
            'description' => $current['descripcion'],
            'image' => $current['imagen'],
            'meta_title' => $current['meta_title'],
            'meta_description' => $current['meta_description'],
            'order' => (int) $current['orden'],
            'active' => (int) $current['estado'] === 1,
        ];

        return self::saveCategory(array_replace($existingValues, $input), $id, true);
    }

    /** @return array<string, mixed> */
    public static function getCategory(int $id): array
    {
        $statement = Connection::get()->prepare(
            'SELECT id, categoria_padre_id, nombre, slug, descripcion, imagen, meta_title,
                    meta_description, estado, orden
             FROM categorias WHERE id = :id'
        );
        $statement->execute(['id' => $id]);
        $row = $statement->fetch();

        if (!is_array($row)) {
            throw new HttpException('Category not found.', 404);
        }

        return $row;
    }

    /** @return array<string, mixed> */
    public static function saveProduct(array $input, int $userId, ?int $id = null): array
    {
        $pdo = Connection::get();
        $removedImageUrls = [];
        $pdo->beginTransaction();

        try {
            $existing = null;
            if ($id !== null) {
                $query = $pdo->prepare('SELECT * FROM productos WHERE id = :id FOR UPDATE');
                $query->execute(['id' => $id]);
                $existing = $query->fetch();
                if (!is_array($existing)) {
                    throw new HttpException('Product not found.', 404);
                }
            }

            $data = $existing === null ? $input : array_replace([
                'category_id' => $existing['categoria_id'],
                'sku' => $existing['sku'],
                'name' => $existing['nombre'],
                'slug' => $existing['slug'],
                'description' => $existing['descripcion'],
                'short_description' => $existing['descripcion_corta'],
                'price' => (string) $existing['precio'],
                'sale_price' => $existing['precio_oferta'],
                'stock_control' => $existing['controlar_stock'],
                'stock' => $existing['stock'],
                'minimum_stock' => $existing['stock_minimo'],
                'weight' => $existing['peso'],
                'meta_title' => $existing['meta_title'],
                'meta_description' => $existing['meta_description'],
                'featured' => $existing['destacado'],
                'inventory_mode' => $existing['modo_inventario'],
                'delivery_type' => $existing['tipo_entrega'],
            ], $input);
            if ($existing !== null && isset($input['inventory_mode']) && $input['inventory_mode'] !== $existing['modo_inventario']) {
                throw new HttpException('Inventory mode cannot be changed after product creation.', 409);
            }

            [$categoryId, $categoryIds] = self::resolveCategories($pdo, $input, $existing);
            $sku = Input::string($data, 'sku', 80);
            $name = Input::string($data, 'name', 200);
            $slug = self::slug(Input::string($data, 'slug', 220));
            $description = Input::string($data, 'description', 65535, false);
            $shortDescription = Input::string($data, 'short_description', 500, false);
            $price = Input::moneyCents($data, 'price');
            $salePrice = Input::moneyCents($data, 'sale_price', false);
            if ($salePrice !== null && $salePrice >= $price) {
                throw new HttpException('Sale price must be lower than the regular price.', 422);
            }
            $deliveryType = $data['delivery_type'] ?? 'fisico';
            if (!in_array($deliveryType, ['fisico', 'digital'], true)) {
                throw new HttpException('Invalid delivery type.', 422);
            }
            if ($existing !== null && $deliveryType !== $existing['tipo_entrega']) {
                $orders = $pdo->prepare(
                    'SELECT 1 FROM detalle_pedido WHERE producto_id = :id LIMIT 1'
                );
                $orders->execute(['id' => $id]);
                if ($orders->fetchColumn() !== false) {
                    throw new HttpException('Delivery type cannot be changed after the product has been ordered.', 409);
                }
            }
            $stockControl = Input::boolean($data, 'stock_control', $deliveryType !== 'digital');
            if ($deliveryType === 'digital' && $stockControl) {
                throw new HttpException('Digital products cannot control stock.', 422);
            }
            $stock = Input::integer($data + ['stock' => 0], 'stock', 0, 4294967295);
            if ($deliveryType === 'digital') {
                $stock = 0;
            }
            $weight = self::decimal($data['weight'] ?? null, 'weight', 3, true);
            $metaTitle = Input::string($data, 'meta_title', 255, false);
            $metaDescription = Input::string($data, 'meta_description', 320, false);
            $featured = Input::boolean($data, 'featured');
            $mode = $data['inventory_mode'] ?? 'simple';
            if (!in_array($mode, ['simple', 'variantes'], true)) {
                throw new HttpException('Invalid inventory mode.', 422);
            }
            if ($mode === 'variantes' && $stock !== 0) {
                throw new HttpException('Variant products cannot store stock on the parent product.', 422);
            }

            $values = [
                'category_id' => $categoryId,
                'sku' => $sku,
                'name' => $name,
                'slug' => $slug,
                'description' => $description,
                'short_description' => $shortDescription,
                'price' => Input::moneyFromCents($price),
                'sale_price' => $salePrice === null ? null : Input::moneyFromCents($salePrice),
                'stock_control' => (int) $stockControl,
                'stock' => $mode === 'variantes' ? 0 : $stock,
                'minimum_stock' => 0,
                'weight' => $weight,
                'meta_title' => $metaTitle,
                'meta_description' => $metaDescription,
                'featured' => (int) $featured,
                'inventory_mode' => $mode,
                'delivery_type' => $deliveryType,
            ];

            if ($id === null) {
                $statement = $pdo->prepare(
                    'INSERT INTO productos
                     (categoria_id, sku, nombre, slug, descripcion, descripcion_corta, precio, precio_oferta,
                     controlar_stock, stock, stock_minimo, peso, meta_title, meta_description, destacado, modo_inventario, tipo_entrega, estado)
                     VALUES
                     (:category_id, :sku, :name, :slug, :description, :short_description, :price, :sale_price,
                     :stock_control, :stock, :minimum_stock, :weight, :meta_title, :meta_description, :featured, :inventory_mode, :delivery_type, 1)'
                );
                $statement->execute($values);
                $id = (int) $pdo->lastInsertId();
            } else {
                $values['id'] = $id;
                $statement = $pdo->prepare(
                    'UPDATE productos SET categoria_id = :category_id, sku = :sku, nombre = :name, slug = :slug,
                     descripcion = :description, descripcion_corta = :short_description, precio = :price,
                     precio_oferta = :sale_price, controlar_stock = :stock_control, stock = :stock,
                     stock_minimo = :minimum_stock, peso = :weight, meta_title = :meta_title,
                     meta_description = :meta_description, destacado = :featured, modo_inventario = :inventory_mode,
                     tipo_entrega = :delivery_type
                     WHERE id = :id'
                );
                $statement->execute($values);
            }

            if ($categoryIds !== null) {
                self::replaceProductCategories($pdo, $id, $categoryIds);
            }

            if ($mode === 'simple') {
                $oldStock = $existing === null ? 0 : (int) $existing['stock'];
                if ($oldStock !== $stock) {
                    self::recordProductStockMovement($pdo, $id, $userId, $oldStock, $stock);
                }
            }

            if (isset($input['images'])) {
                $previousImages = [];
                if ($existing !== null) {
                    $previousQuery = $pdo->prepare('SELECT ruta FROM producto_imagenes WHERE producto_id = :id');
                    $previousQuery->execute(['id' => $id]);
                    $previousImages = $previousQuery->fetchAll(PDO::FETCH_COLUMN);
                }
                self::replaceProductImages($pdo, $id, $input['images']);
                if ($previousImages !== []) {
                    $currentQuery = $pdo->prepare('SELECT ruta FROM producto_imagenes WHERE producto_id = :id');
                    $currentQuery->execute(['id' => $id]);
                    $currentImages = $currentQuery->fetchAll(PDO::FETCH_COLUMN);
                    $removedImageUrls = array_values(array_diff($previousImages, $currentImages));
                }
            }

            if (isset($input['variants'])) {
                if ($mode !== 'variantes') {
                    throw new HttpException('Only variant products may contain variants.', 422);
                }
                self::saveProductVariants($pdo, $id, $input['variants'], $existing !== null, $userId);
            } elseif ($mode === 'variantes' && $existing === null) {
                throw new HttpException('Variant products require at least one variant.', 422);
            }

            if ($mode === 'variantes') {
                $variantCount = $pdo->prepare('SELECT COUNT(*) FROM producto_variantes WHERE producto_id = :id AND estado = 1');
                $variantCount->execute(['id' => $id]);
                if ((int) $variantCount->fetchColumn() < 1) {
                    throw new HttpException('Variant products require at least one active variant.', 422);
                }
            }

            $pdo->commit();

            self::deleteUnreferencedCloudinaryImages($removedImageUrls);

            return self::getProductById($id);
        } catch (\Throwable $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $exception;
        }
    }

    /** @return array<string, mixed> */
    public static function getProductById(int $id): array
    {
        $statement = Connection::get()->prepare('SELECT slug FROM productos WHERE id = :id');
        $statement->execute(['id' => $id]);
        $slug = $statement->fetchColumn();

        if (!is_string($slug)) {
            throw new HttpException('Product not found.', 404);
        }

        return self::getProduct($slug, true);
    }

    /** @return array<string, mixed> */
    public static function getAdminProduct(int $id): array
    {
        $statement = Connection::get()->prepare(
            'SELECT p.*, c.nombre AS categoria
             FROM productos p LEFT JOIN categorias c ON c.id = p.categoria_id
             WHERE p.id = :id'
        );
        $statement->execute(['id' => $id]);
        $product = $statement->fetch();
        if (!is_array($product)) {
            throw new HttpException('Product not found.', 404);
        }
        $product = self::attachCategories([$product], true)[0];
        $images = Connection::get()->prepare(
            'SELECT id, ruta, texto_alternativo, es_principal, orden
             FROM producto_imagenes WHERE producto_id = :id ORDER BY es_principal DESC, orden, id'
        );
        $images->execute(['id' => $id]);
        $product['images'] = $images->fetchAll();
        $variants = Connection::get()->prepare(
            'SELECT id, sku, nombre, atributos, precio, stock, stock_minimo, estado
             FROM producto_variantes WHERE producto_id = :id ORDER BY id'
        );
        $variants->execute(['id' => $id]);
        $product['variants'] = self::decodeVariantAttributes($variants->fetchAll());
        $product['digital_files'] = DigitalFileService::listForProduct($id);

        return $product;
    }

    public static function deactivateProduct(int $id): void
    {
        $statement = Connection::get()->prepare('UPDATE productos SET estado = 0 WHERE id = :id');
        $statement->execute(['id' => $id]);
        self::requireAffectedOrExisting($statement->rowCount(), 'productos', $id);
    }

    /** @param array<string, mixed> $input
     *  @return array{active:bool}
     */
    public static function setProductActive(int $id, array $input): array
    {
        if (!array_key_exists('active', $input)) {
            throw new HttpException('Field active is required.', 422);
        }
        $active = Input::boolean($input, 'active');
        self::getAdminProduct($id);
        $statement = Connection::get()->prepare('UPDATE productos SET estado = :status WHERE id = :id');
        $statement->execute(['status' => (int) $active, 'id' => $id]);

        return ['active' => $active];
    }

    /**
     * Devuelve la categoría principal y la lista completa.
     * Una lista null significa que las categorías guardadas no se tocan.
     *
     * @return array{0: ?int, 1: ?list<int>}
     */
    private static function resolveCategories(PDO $pdo, array $input, ?array $existing): array
    {
        $current = $existing === null || $existing['categoria_id'] === null
            ? null
            : (int) $existing['categoria_id'];

        if (array_key_exists('category_ids', $input)) {
            $raw = $input['category_ids'];
            if (!is_array($raw) || !array_is_list($raw) || count($raw) > 50) {
                throw new HttpException('Categories must be a list of ids.', 422);
            }
        } elseif (array_key_exists('category_id', $input)) {
            $raw = $input['category_id'] === null || $input['category_id'] === '' ? [] : [$input['category_id']];
            // Un formulario antiguo que reenvía la misma principal no borra las demás.
            if ($existing !== null && ($raw === [] ? null : (int) $raw[0]) === $current) {
                return [$current, null];
            }
        } else {
            return [$current, $existing === null ? [] : null];
        }

        $ids = [];
        foreach ($raw as $value) {
            $ids[] = Input::id(['category_id' => $value], 'category_id');
        }
        $ids = array_values(array_unique($ids));

        $linked = [];
        if ($existing !== null) {
            $query = $pdo->prepare('SELECT categoria_id FROM producto_categoria WHERE producto_id = :id');
            $query->execute(['id' => $existing['id']]);
            $linked = array_map('intval', $query->fetchAll(PDO::FETCH_COLUMN));
        }

        $active = $pdo->prepare('SELECT 1 FROM categorias WHERE id = :id AND estado = 1');
        foreach ($ids as $categoryId) {
            if (in_array($categoryId, $linked, true)) {
                continue;
            }
            $active->execute(['id' => $categoryId]);
            if ($active->fetchColumn() === false) {
                throw new HttpException('Selected category is not available.', 422);
            }
        }

        $primary = in_array($current, $ids, true) ? $current : ($ids[0] ?? null);

        return [$primary, $ids];
    }

    /** @param list<int> $categoryIds */
    private static function replaceProductCategories(PDO $pdo, int $productId, array $categoryIds): void
    {
        $pdo->prepare('DELETE FROM producto_categoria WHERE producto_id = :id')->execute(['id' => $productId]);
        $insert = $pdo->prepare(
            'INSERT INTO producto_categoria (producto_id, categoria_id) VALUES (:product_id, :category_id)'
        );
        foreach ($categoryIds as $categoryId) {
            $insert->execute(['product_id' => $productId, 'category_id' => $categoryId]);
        }
    }

    /** @param list<array<string, mixed>> $products
     *  @return list<array<string, mixed>>
     */
    private static function attachCategories(array $products, bool $includeDisabled): array
    {
        if ($products === []) {
            return [];
        }

        $ids = array_map(static fn (array $product): int => (int) $product['id'], $products);
        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $activeOnly = $includeDisabled ? '' : ' AND c.estado = 1';
        $statement = Connection::get()->prepare(
            "SELECT pc.producto_id, c.id, c.nombre, c.slug
             FROM producto_categoria pc
             JOIN categorias c ON c.id = pc.categoria_id
             WHERE pc.producto_id IN ({$placeholders}){$activeOnly}
             ORDER BY c.orden, c.nombre"
        );
        $statement->execute($ids);

        $byProduct = [];
        foreach ($statement->fetchAll() as $row) {
            $byProduct[(int) $row['producto_id']][] = [
                'id' => (int) $row['id'],
                'nombre' => $row['nombre'],
                'slug' => $row['slug'],
            ];
        }

        foreach ($products as &$product) {
            $product['categorias'] = $byProduct[(int) $product['id']] ?? [];
            $product['category_ids'] = array_column($product['categorias'], 'id');
        }
        unset($product);

        return $products;
    }

    private static function replaceProductImages(PDO $pdo, int $productId, mixed $images): void
    {
        if (!is_array($images) || !array_is_list($images)) {
            throw new HttpException('Images must be a list of image records.', 422);
        }

        $pdo->prepare('DELETE FROM producto_imagenes WHERE producto_id = :id')->execute(['id' => $productId]);
        $insert = $pdo->prepare(
            'INSERT INTO producto_imagenes (producto_id, ruta, texto_alternativo, es_principal, orden)
             VALUES (:product_id, :path, :alt, :primary, :sort_order)'
        );

        foreach ($images as $index => $image) {
            if (!is_array($image)) {
                throw new HttpException('Each image must be an object.', 422);
            }
            $insert->execute([
                'product_id' => $productId,
                'path' => self::imagePath(Input::string($image, 'path', 2048)),
                'alt' => Input::string($image, 'alt', 255, false),
                'primary' => (int) Input::boolean($image, 'primary', $index === 0),
                'sort_order' => Input::integer($image + ['order' => $index], 'order', -2147483648, 2147483647),
            ]);
        }
    }

    /** @param list<string> $candidateUrls */
    private static function deleteUnreferencedCloudinaryImages(array $candidateUrls): void
    {
        if ($candidateUrls === []) {
            return;
        }

        $pdo = Connection::get();
        $references = $pdo->prepare(
            'SELECT
                (SELECT COUNT(*) FROM producto_imagenes WHERE ruta = :product_url) +
                (SELECT COUNT(*) FROM categorias WHERE imagen = :category_url) +
                (SELECT COUNT(*) FROM articulos_blog WHERE imagen_portada = :blog_url)'
        );

        foreach (array_unique($candidateUrls) as $url) {
            try {
                $references->execute([
                    'product_url' => $url,
                    'category_url' => $url,
                    'blog_url' => $url,
                ]);
                if ((int) $references->fetchColumn() === 0) {
                    ImageStorageService::deleteCloudinaryImage($url);
                }
            } catch (\Throwable $exception) {
                error_log('[cloudinary cleanup] ' . $exception->getMessage());
            }
        }
    }

    private static function saveProductVariants(PDO $pdo, int $productId, mixed $variants, bool $updating, int $userId): void
    {
        if (!is_array($variants) || !array_is_list($variants) || count($variants) < 1 || count($variants) > 100) {
            throw new HttpException('Variants must be a list of 1 to 100 records.', 422);
        }

        $existingIds = [];
        if ($updating) {
            $query = $pdo->prepare(            'SELECT id, stock FROM producto_variantes WHERE producto_id = :id FOR UPDATE');
            $query->execute(['id' => $productId]);
            $existingRows = $query->fetchAll();
            $existingIds = array_map(static fn (array $row): int => (int) $row['id'], $existingRows);
            $existingStocks = [];
            foreach ($existingRows as $row) {
                $existingStocks[(int) $row['id']] = (int) $row['stock'];
            }
        }
        $seenIds = [];
        $insert = $pdo->prepare(
            'INSERT INTO producto_variantes
             (producto_id, sku, nombre, atributos, precio, stock, stock_minimo, estado)
             VALUES (:product_id, :sku, :name, :attributes, :price, :stock, :minimum_stock, 1)'
        );
        $update = $pdo->prepare(
            'UPDATE producto_variantes SET sku = :sku, nombre = :name, atributos = :attributes,
             precio = :price, stock = :stock, stock_minimo = 0, estado = 1
             WHERE id = :id AND producto_id = :product_id'
        );

        foreach ($variants as $variant) {
            if (!is_array($variant)) {
                throw new HttpException('Each variant must be an object.', 422);
            }
            $attributes = $variant['attributes'] ?? new \stdClass();
            if (
                (!is_array($attributes) && !$attributes instanceof \stdClass)
                || (is_array($attributes) && $attributes !== [] && array_is_list($attributes))
            ) {
                throw new HttpException('Variant attributes must be an object.', 422);
            }
            if ($attributes === []) {
                $attributes = new \stdClass();
            }
            $price = Input::moneyCents($variant, 'price', false);
            $values = [
                'product_id' => $productId,
                'sku' => Input::string($variant, 'sku', 80),
                'name' => Input::string($variant, 'name', 150),
                'attributes' => json_encode($attributes, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
                'price' => $price === null ? null : Input::moneyFromCents($price),
            ];
            if (isset($variant['id'])) {
                $variantId = Input::id($variant, 'id');
                if (!$updating || !in_array($variantId, $existingIds, true) || isset($seenIds[$variantId])) {
                    throw new HttpException('Variant id does not belong to this product.', 422);
                }
                $newStock = Input::integer($variant + ['stock' => $existingStocks[$variantId]], 'stock', 0, 4294967295);
                $seenIds[$variantId] = true;
                $update->execute($values + ['stock' => $newStock, 'id' => $variantId, 'product_id' => $productId]);
                if ($newStock !== $existingStocks[$variantId]) {
                    self::recordVariantStockMovement($pdo, $productId, $variantId, $userId, $existingStocks[$variantId], $newStock);
                }
            } else {
                $initialStock = Input::integer($variant + ['stock' => 0], 'stock', 0, 4294967295);
                $insert->execute($values + ['stock' => $initialStock, 'minimum_stock' => 0]);
                $variantId = (int) $pdo->lastInsertId();
                if ($initialStock > 0) {
                    self::recordVariantStockMovement($pdo, $productId, $variantId, $userId, 0, $initialStock);
                }
            }
        }

        if ($updating) {
            $removedIds = array_values(array_diff($existingIds, array_keys($seenIds)));
            if ($removedIds !== []) {
                $placeholders = [];
                $parameters = ['product_id' => $productId];
                foreach ($removedIds as $index => $removedId) {
                    $key = 'removed_' . $index;
                    $placeholders[] = ':' . $key;
                    $parameters[$key] = $removedId;
                }
                $statement = $pdo->prepare(
                    'UPDATE producto_variantes SET estado = 0 WHERE producto_id = :product_id AND id IN ('
                    . implode(',', $placeholders) . ')'
                );
                $statement->execute($parameters);
            }
        }
    }

    private static function recordProductStockMovement(PDO $pdo, int $productId, int $userId, int $oldStock, int $newStock): void
    {
        $statement = $pdo->prepare(
            'INSERT INTO movimientos_inventario
             (producto_id, variante_id, usuario_id, tipo, cantidad, stock_anterior, stock_nuevo, observaciones)
             VALUES (:product_id, NULL, :user_id, \'ajuste\', :quantity, :old_stock, :new_stock, :notes)'
        );
        $statement->execute([
            'product_id' => $productId,
            'user_id' => $userId,
            'quantity' => abs($newStock - $oldStock),
            'old_stock' => $oldStock,
            'new_stock' => $newStock,
            'notes' => 'Stock actualizado desde el formulario de producto.',
        ]);
    }

    private static function recordVariantStockMovement(PDO $pdo, int $productId, int $variantId, int $userId, int $oldStock, int $newStock): void
    {
        $statement = $pdo->prepare(
            'INSERT INTO movimientos_inventario
             (producto_id, variante_id, usuario_id, tipo, cantidad, stock_anterior, stock_nuevo, observaciones)
             VALUES (:product_id, :variant_id, :user_id, \'ajuste\', :quantity, :old_stock, :new_stock, :notes)'
        );
        $statement->execute([
            'product_id' => $productId,
            'variant_id' => $variantId,
            'user_id' => $userId,
            'quantity' => abs($newStock - $oldStock),
            'old_stock' => $oldStock,
            'new_stock' => $newStock,
            'notes' => 'Stock de variante actualizado desde el formulario de producto.',
        ]);
    }

    private static function slug(string $slug): string
    {
        if (!preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/D', $slug)) {
            throw new HttpException('Slug must contain lowercase letters, numbers and single hyphens.', 422);
        }

        return $slug;
    }

    /** @param list<array<string, mixed>> $variants
     *  @return list<array<string, mixed>>
     */
    private static function decodeVariantAttributes(array $variants): array
    {
        foreach ($variants as &$variant) {
            $attributes = $variant['atributos'] ?? null;
            $variant['atributos'] = is_string($attributes)
                ? json_decode($attributes, false, 512, JSON_THROW_ON_ERROR)
                : new \stdClass();
        }

        return $variants;
    }

    private static function imagePath(?string $path): ?string
    {
        if ($path === null || $path === '') {
            return null;
        }
        if (
            str_starts_with($path, '/')
            && !str_starts_with($path, '//')
            && !str_contains($path, '..')
            && !str_contains($path, '\\')
        ) {
            return $path;
        }
        if (filter_var($path, FILTER_VALIDATE_URL) !== false
            && parse_url($path, PHP_URL_SCHEME) === 'https'
            && parse_url($path, PHP_URL_HOST) === 'res.cloudinary.com') {
            return $path;
        }

        throw new HttpException('Image paths must be site-relative URLs or Cloudinary HTTPS URLs.', 422);
    }

    private static function decimal(mixed $value, string $field, int $scale, bool $nullable): ?string
    {
        if (($value === null || $value === '') && $nullable) {
            return null;
        }
        if (!is_string($value) && !is_int($value)) {
            throw new HttpException("Field {$field} must be a decimal number.", 422);
        }
        $pattern = '/^(0|[1-9][0-9]{0,6})(?:\.([0-9]{1,' . $scale . '}))?$/D';
        if (!preg_match($pattern, (string) $value)) {
            throw new HttpException("Field {$field} has an invalid decimal format.", 422);
        }

        return (string) $value;
    }

    private static function requireAffectedOrExisting(int $affected, string $table, int $id): void
    {
        if ($affected > 0) {
            return;
        }
        $statement = Connection::get()->prepare("SELECT 1 FROM {$table} WHERE id = :id");
        $statement->execute(['id' => $id]);
        if ($statement->fetchColumn() === false) {
            throw new HttpException('Resource not found.', 404);
        }
    }

    private static function queryInteger(?string $value, int $default, int $max): int
    {
        if ($value === null || $value === '') {
            return $default;
        }
        $parsed = filter_var($value, FILTER_VALIDATE_INT);
        if ($parsed === false || $parsed < 1 || $parsed > $max) {
            throw new HttpException('Invalid pagination value.', 422);
        }

        return $parsed;
    }
}