<?php

declare(strict_types=1);

namespace DesignLila\Orders;

use DesignLila\Database\Connection;
use DesignLila\Shipping\ShippingRateService;
use DesignLila\Support\MailDeliveryException;
use DesignLila\Support\HttpException;
use DesignLila\Support\Input;
use PDO;

final class CommerceService
{
    private const ORDER_STATES = [
        'pendiente_pago',
        'pago_confirmado',
        'en_preparacion',
        'listo_para_envio',
        'enviado',
        'entregado',
        'cancelado',
        'reembolsado',
    ];

    /** @return array<string, mixed> */
    public static function createGuestCheckout(array $orderInput, array $paymentInput, ?array $file): array
    {
        $method = Input::string($paymentInput, 'method', 50);
        $transactionReference = Input::string($paymentInput, 'transaction_reference', 120, false);
        $receiptReference = PaymentReceiptStorageService::store($file);

        try {
            return self::createOrder($orderInput, null, null, [
                'method' => $method,
                'transaction_reference' => $transactionReference,
                'receipt_reference' => $receiptReference,
            ]);
        } catch (\Throwable $exception) {
            PaymentReceiptStorageService::delete($receiptReference);
            throw $exception;
        }
    }

    /** @return array<string, mixed> */
    public static function createManualOrder(array $input, int $userId): array
    {
        $payment = $input['payment'] ?? null;
        if (!is_array($payment)) {
            throw new HttpException('Payment method is required for a manual order.', 422);
        }

        return self::createOrder($input, $userId, [
            'method' => Input::string($payment, 'method', 50),
            'transaction_reference' => Input::string($payment, 'transaction_reference', 120, false),
        ]);
    }

    /** @param array{method:string,transaction_reference:?string}|null $manualPayment
     *  @param array{method:string,transaction_reference:?string,receipt_reference:string}|null $checkoutPayment
     *  @return array<string, mixed>
     */
    private static function createOrder(
        array $input,
        ?int $registeredBy,
        ?array $manualPayment,
        ?array $checkoutPayment = null,
    ): array {
        $customer = $input['customer'] ?? null;
        $shipping = $input['shipping'] ?? null;
        $items = $input['items'] ?? null;
        if (
            !is_array($customer)
            || ($shipping !== null && !is_array($shipping))
            || !is_array($items)
            || !array_is_list($items)
        ) {
            throw new HttpException('Customer and items are required; shipping details are required for physical products.', 422);
        }
        if ($items === [] || count($items) > 30) {
            throw new HttpException('An order must contain between 1 and 30 item lines.', 422);
        }

        $name = Input::string($customer, 'name', 150);
        $lastName = Input::string($customer, 'last_name', 150, false);
        $email = Input::email(Input::string($customer, 'email', 190));
        $phone = Input::string($customer, 'phone', 30);
        $document = Input::string($customer, 'document', 40, false);
        $normalizedItems = self::normalizeItems($items, $registeredBy !== null);
        $pdo = Connection::get();
        $pdo->beginTransaction();

        try {
            $clientId = self::findOrCreateCustomer($pdo, $name, $lastName, $email, $phone, $document);
            $reference = 'DL' . strtoupper(bin2hex(random_bytes(10)));
            $subtotalCents = 0;
            $discountCents = 0;
            $snapshots = [];
            $quantityDiscounts = [];
            $quantityPriceTiers = [];
            $quantitiesByVariant = [];
            foreach ($normalizedItems as $normalizedItem) {
                if ($normalizedItem['type'] !== 'catalog') {
                    continue;
                }
                $quantityKey = $normalizedItem['product_id'] . ':' . ($normalizedItem['variant_id'] ?? 0);
                $quantitiesByVariant[$quantityKey] =
                    ($quantitiesByVariant[$quantityKey] ?? 0) + $normalizedItem['quantity'];
            }

            foreach ($normalizedItems as $item) {
                if ($item['type'] === 'custom') {
                    $unitCents = $item['unit_price_cents'];
                    $lineCents = $unitCents * $item['quantity'];
                    $subtotalCents += $lineCents;
                    if ($lineCents > 999999999999 || $subtotalCents > 999999999999) {
                        throw new HttpException('Order total exceeds the supported monetary range.', 422);
                    }
                    $snapshots[] = [
                        'product_id' => null,
                        'variant_id' => null,
                        'name' => $item['name'],
                        'variant_name' => null,
                        'sku' => $item['sku'],
                        'quantity' => $item['quantity'],
                        'unit_price' => Input::moneyFromCents($unitCents),
                        'subtotal' => Input::moneyFromCents($lineCents),
                        'attributes' => null,
                        'delivery_type' => $item['delivery_type'],
                    ];
                    continue;
                }

                $productQuery = $pdo->prepare(
                    'SELECT id, sku, nombre, precio, precio_oferta, controlar_stock, stock,
                            modo_inventario, tipo_entrega, estado
                     FROM productos WHERE id = :id FOR UPDATE'
                );
                $productQuery->execute(['id' => $item['product_id']]);
                $product = $productQuery->fetch();
                if (!is_array($product) || (int) $product['estado'] !== 1) {
                    throw new HttpException('A selected product is no longer available.', 409);
                }
                if (!in_array($product['tipo_entrega'], ['fisico', 'digital'], true)) {
                    throw new HttpException('A selected product has an invalid delivery type.', 409);
                }

                $productId = (int) $product['id'];
                if (!array_key_exists($productId, $quantityDiscounts)) {
                    $discountQuery = $pdo->prepare(
                        'SELECT porcentaje, cantidad_minima
                         FROM producto_descuentos_cantidad
                         WHERE producto_id = :product_id
                         FOR UPDATE'
                    );
                    $discountQuery->execute(['product_id' => $productId]);
                    $discount = $discountQuery->fetch();
                    $quantityDiscounts[$productId] = is_array($discount) ? $discount : null;

                    $tierQuery = $pdo->prepare(
                        'SELECT cantidad_desde, cantidad_hasta, precio_unitario
                         FROM producto_precios_cantidad
                         WHERE producto_id = :product_id
                         ORDER BY cantidad_desde FOR UPDATE'
                    );
                    $tierQuery->execute(['product_id' => $productId]);
                    $quantityPriceTiers[$productId] = $tierQuery->fetchAll();
                    if ($quantityDiscounts[$productId] !== null && $quantityPriceTiers[$productId] !== []) {
                        throw new HttpException(
                            'Este producto tiene reglas de precio y descuento por cantidad incompatibles. Contacta a la tienda.',
                            409,
                        );
                    }
                }

                $variant = null;
                $unitCents = self::productPriceCents($product);
                $variantName = null;
                $attributes = null;
                if ($product['modo_inventario'] === 'variantes') {
                    if ($item['variant_id'] === null) {
                        throw new HttpException('A variant must be selected for each variant product.', 422);
                    }
                    $variantQuery = $pdo->prepare(
                        'SELECT id, producto_id, sku, nombre, atributos, precio, stock, estado
                         FROM producto_variantes WHERE id = :id FOR UPDATE'
                    );
                    $variantQuery->execute(['id' => $item['variant_id']]);
                    $variant = $variantQuery->fetch();
                    if (
                        !is_array($variant)
                        || (int) $variant['producto_id'] !== (int) $product['id']
                        || (int) $variant['estado'] !== 1
                    ) {
                        throw new HttpException('A selected product variant is unavailable.', 409);
                    }
                    if ($variant['precio'] !== null) {
                        $unitCents = Input::centsFromDatabase($variant['precio']);
                    }
                    $variantName = $variant['nombre'];
                    $attributes = $variant['atributos'];
                } elseif ($item['variant_id'] !== null) {
                    throw new HttpException('A variant was provided for a simple product.', 422);
                }

                $quantityKey = $productId . ':' . ($variant === null ? 0 : (int) $variant['id']);
                $quantity = $quantitiesByVariant[$quantityKey] ?? $item['quantity'];
                $tierPrice = self::quantityTierPrice($quantityPriceTiers[$productId], $quantity);
                if ($tierPrice !== null) {
                    $unitCents = Input::centsFromDatabase($tierPrice);
                }

                if ($product['tipo_entrega'] === 'digital') {
                    $filesQuery = $pdo->prepare(
                        'SELECT 1 FROM producto_archivos_digitales
                         WHERE producto_id = :product_id AND estado = 1
                           AND (variante_id IS NULL OR variante_id = :variant_id)
                         LIMIT 1'
                    );
                    $filesQuery->execute([
                        'product_id' => $product['id'],
                        'variant_id' => $variant === null ? null : $variant['id'],
                    ]);
                    if ($filesQuery->fetchColumn() === false) {
                        throw new HttpException('A selected digital product has no downloadable files available.', 409);
                    }
                }

                $stock = $variant === null ? (int) $product['stock'] : (int) $variant['stock'];
                if (
                    $product['tipo_entrega'] === 'fisico'
                    && (int) $product['controlar_stock'] === 1
                    && $stock < $item['quantity']
                ) {
                    throw new HttpException('There is not enough stock to place this order.', 409);
                }

                $lineCents = $unitCents * $item['quantity'];
                $subtotalCents += $lineCents;
                $quantityDiscount = $quantityDiscounts[$productId];
                if (
                    $tierPrice === null
                    &&
                    is_array($quantityDiscount)
                    && $item['quantity'] >= (int) $quantityDiscount['cantidad_minima']
                ) {
                    $percentage = (string) $quantityDiscount['porcentaje'];
                    [$whole, $fraction] = array_pad(explode('.', $percentage, 2), 2, '');
                    $percentageBasisPoints = ((int) $whole * 100) + (int) str_pad($fraction, 2, '0');
                    $discountPerUnitCents = min(
                        max(0, $unitCents - 1),
                        intdiv(($unitCents * $percentageBasisPoints) + 5000, 10000),
                    );
                    $discountCents += $discountPerUnitCents * $item['quantity'];
                }
                if ($lineCents > 999999999999 || $subtotalCents > 999999999999) {
                    throw new HttpException('Order total exceeds the supported monetary range.', 422);
                }
                $snapshots[] = [
                    'product_id' => (int) $product['id'],
                    'variant_id' => $variant === null ? null : (int) $variant['id'],
                    'name' => $product['nombre'],
                    'variant_name' => $variantName,
                    'sku' => $variant['sku'] ?? $product['sku'],
                    'quantity' => $item['quantity'],
                    'unit_price' => Input::moneyFromCents($unitCents),
                    'subtotal' => Input::moneyFromCents($lineCents),
                    'attributes' => $attributes,
                    'delivery_type' => $product['tipo_entrega'],
                ];
            }

            $requiresShipping = count(array_filter(
                $snapshots,
                static fn (array $item): bool => $item['delivery_type'] === 'fisico',
            )) > 0;
            $shippingQuotePending = false;
            if ($requiresShipping) {
                if (!is_array($shipping)) {
                    throw new HttpException('Shipping details are required for orders containing physical products.', 422);
                }
                $recipient = Input::string($shipping, 'recipient', 150);
                $address = Input::string($shipping, 'address', 255);
                $complement = Input::string($shipping, 'complement', 255, false);
                $city = Input::string($shipping, 'city', 100);
                $department = Input::string($shipping, 'department', 100);
                $postalCode = Input::string($shipping, 'postal_code', 20, false);
                $country = Input::string($shipping + ['country' => 'Colombia'], 'country', 100);
                $destination = ShippingRateService::resolveDestination(
                    $city,
                    $department,
                    allowUnknown: $registeredBy !== null,
                );
                $shippingFee = $destination['cost_cents'];
                $shippingQuotePending = $destination['quote_pending'];
            } else {
                $recipient = mb_substr(trim($name . ' ' . ($lastName ?? '')), 0, 150);
                $address = $complement = $city = $department = $postalCode = $country = null;
                $shippingFee = 0;
            }
            $totalCents = $subtotalCents - $discountCents + $shippingFee;
            if ($totalCents > 999999999999) {
                throw new HttpException('Order total exceeds the supported monetary range.', 422);
            }
            $origin = $registeredBy === null ? 'web' : 'manual';
            $order = $pdo->prepare(
                'INSERT INTO pedidos
                 (referencia, cliente_id, nombre_cliente, email_cliente, telefono_cliente,
                  nombre_receptor_envio, direccion_envio, complemento_envio,
                  ciudad_envio, departamento_envio, codigo_postal_envio, pais_envio,
                  subtotal, costo_envio, envio_por_cotizar, descuento, total, estado, requiere_envio, origen, registrado_por,
                  fecha_agendamiento, fecha_entrega_programada)
                 VALUES
                 (:reference, :customer_id, :customer_name, :email, :phone,
                  :recipient, :address, :complement, :city, :department, :postal_code, :country,
                  :subtotal, :shipping_fee, :shipping_quote_pending, :discount, :total, \'pendiente_pago\', :requires_shipping,
                  :origin, :registered_by, :scheduled_date, NULL)'
            );
            $order->execute([
                'reference' => $reference,
                'customer_id' => $clientId,
                'customer_name' => mb_substr(trim($name . ' ' . ($lastName ?? '')), 0, 150),
                'email' => $email,
                'phone' => $phone,
                'recipient' => $recipient,
                'address' => $address,
                'complement' => $complement,
                'city' => $city,
                'department' => $department,
                'postal_code' => $postalCode,
                'country' => $country,
                'subtotal' => Input::moneyFromCents($subtotalCents),
                'shipping_fee' => Input::moneyFromCents($shippingFee),
                'shipping_quote_pending' => (int) $shippingQuotePending,
                'discount' => Input::moneyFromCents($discountCents),
                'total' => Input::moneyFromCents($totalCents),
                'requires_shipping' => (int) $requiresShipping,
                'origin' => $origin,
                'registered_by' => $registeredBy,
                'scheduled_date' => $checkoutPayment === null ? null : date('Y-m-d'),
            ]);
            $orderId = (int) $pdo->lastInsertId();

            $detail = $pdo->prepare(
                'INSERT INTO detalle_pedido
                 (pedido_id, producto_id, variante_id, nombre_producto, nombre_variante, sku_producto,
                  cantidad, precio_unitario, subtotal, atributos_variante, tipo_entrega)
                 VALUES (:order_id, :product_id, :variant_id, :name, :variant_name, :sku,
                         :quantity, :unit_price, :subtotal, :attributes, :delivery_type)'
            );
            foreach ($snapshots as $snapshot) {
                $detail->execute([
                    'order_id' => $orderId,
                    'product_id' => $snapshot['product_id'],
                    'variant_id' => $snapshot['variant_id'],
                    'name' => $snapshot['name'],
                    'variant_name' => $snapshot['variant_name'],
                    'sku' => $snapshot['sku'],
                    'quantity' => $snapshot['quantity'],
                    'unit_price' => $snapshot['unit_price'],
                    'subtotal' => $snapshot['subtotal'],
                    'attributes' => $snapshot['attributes'],
                    'delivery_type' => $snapshot['delivery_type'],
                ]);
            }

            $paymentId = null;
            if ($manualPayment !== null) {
                $paymentInsert = $pdo->prepare(
                    'INSERT INTO pagos
                     (pedido_id, metodo, referencia_transaccion, monto, estado)
                     VALUES (:order_id, :method, :transaction_reference, :amount, \'pendiente\')'
                );
                $paymentInsert->execute([
                    'order_id' => $orderId,
                    'method' => $manualPayment['method'],
                    'transaction_reference' => $manualPayment['transaction_reference'],
                    'amount' => Input::moneyFromCents($totalCents),
                ]);
                $paymentId = (int) $pdo->lastInsertId();
            } elseif ($checkoutPayment !== null) {
                $paymentInsert = $pdo->prepare(
                    'INSERT INTO pagos
                     (pedido_id, metodo, referencia_transaccion, comprobante, monto, estado, fecha_pago)
                     VALUES (:order_id, :method, :transaction_reference, :receipt, :amount, \'reportado\', CURRENT_TIMESTAMP)'
                );
                $paymentInsert->execute([
                    'order_id' => $orderId,
                    'method' => $checkoutPayment['method'],
                    'transaction_reference' => $checkoutPayment['transaction_reference'],
                    'receipt' => $checkoutPayment['receipt_reference'],
                    'amount' => Input::moneyFromCents($totalCents),
                ]);
                $paymentId = (int) $pdo->lastInsertId();
            }

            $history = $pdo->prepare(
                'INSERT INTO pedido_historial_estados
                 (pedido_id, usuario_id, estado_anterior, estado_nuevo, comentario)
                 VALUES (:order_id, :user_id, NULL, \'pendiente_pago\', :comment)'
            );
            $history->execute([
                'order_id' => $orderId,
                'user_id' => $registeredBy,
                'comment' => $manualPayment !== null ? 'Pedido registrado manualmente' : ($checkoutPayment !== null ? 'Pedido creado con comprobante de pago' : 'Pedido creado por checkout'),
            ]);
            if ($requiresShipping) {
                $addressInsert = $pdo->prepare(
                    'INSERT INTO direcciones
                     (cliente_id, nombre_receptor, telefono, direccion, complemento, ciudad, departamento, codigo_postal, principal)
                     VALUES (:customer_id, :recipient, :phone, :address, :complement, :city, :department, :postal_code, 0)'
                );
                $addressInsert->execute([
                    'customer_id' => $clientId, 'recipient' => $recipient, 'phone' => $phone,
                    'address' => $address, 'complement' => $complement, 'city' => $city,
                    'department' => $department, 'postal_code' => $postalCode,
                ]);
                $shippingInsert = $pdo->prepare(
                    'INSERT INTO envios (pedido_id, estado) VALUES (:order_id, \'pendiente_preparacion\')'
                );
                $shippingInsert->execute(['order_id' => $orderId]);
            }
            $pdo->commit();

            $response = [
                'reference' => $reference,
                'status' => 'pendiente_pago',
                'requires_shipping' => $requiresShipping,
                'subtotal' => Input::moneyFromCents($subtotalCents),
                'discount' => Input::moneyFromCents($discountCents),
                'shipping_cost' => Input::moneyFromCents($shippingFee),
                'shipping_quote_pending' => $shippingQuotePending,
                'total' => Input::moneyFromCents($totalCents),
                'currency' => self::publicConfig('moneda') ?? 'COP',
                'items' => array_map(static fn (array $item): array => [
                    'name' => $item['name'],
                    'variant_name' => $item['variant_name'],
                    'sku' => $item['sku'],
                    'quantity' => $item['quantity'],
                    'unit_price' => $item['unit_price'],
                    'subtotal' => $item['subtotal'],
                    'delivery_type' => $item['delivery_type'],
                ], $snapshots),
            ];
            if ($manualPayment !== null) {
                $response['order_id'] = $orderId;
                $response['origin'] = $origin;
                $response['registered_by'] = $registeredBy;
                $response['payment_method'] = $manualPayment['method'];
                $response['payment_id'] = $paymentId;
                $response['scheduled_date'] = null;
                $response['scheduled_delivery_date'] = null;
            } elseif ($checkoutPayment !== null) {
                $response['payment_id'] = $paymentId;
                $response['payment_status'] = 'reportado';
                $response['scheduled_date'] = date('Y-m-d');
                $response['scheduled_delivery_date'] = null;
            }

            return $response;
        } catch (\Throwable $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $exception;
        }
    }

    /** @return array<string, mixed> */
    public static function reportPayment(array $input, ?array $file): array
    {
        $reference = Input::string($input, 'order_reference', 40);
        $email = Input::email(Input::string($input, 'email', 190));
        $method = Input::string($input, 'method', 50);
        $transactionReference = Input::string($input, 'transaction_reference', 120, false);
        $pdo = Connection::get();
        $preflight = $pdo->prepare(
            'SELECT id FROM pedidos
             WHERE referencia = :reference AND LOWER(email_cliente) = :email AND estado = \'pendiente_pago\'
             LIMIT 1'
        );
        $preflight->execute(['reference' => $reference, 'email' => $email]);
        $orderId = $preflight->fetchColumn();
        if ($orderId === false) {
            throw new HttpException('Order not found or cannot accept a payment report.', 404);
        }
        $pending = $pdo->prepare(
            'SELECT 1 FROM pagos WHERE pedido_id = :id AND estado = \'reportado\' LIMIT 1'
        );
        $pending->execute(['id' => $orderId]);
        if ($pending->fetchColumn() !== false) {
            throw new HttpException('A payment report is already awaiting review.', 409);
        }

        $receiptReference = PaymentReceiptStorageService::store($file);
        try {
            $pdo->beginTransaction();
            $orderQuery = $pdo->prepare(
                'SELECT id, total, estado, origen FROM pedidos
                 WHERE referencia = :reference AND LOWER(email_cliente) = :email LIMIT 1 FOR UPDATE'
            );
            $orderQuery->execute(['reference' => $reference, 'email' => $email]);
            $order = $orderQuery->fetch();
            if (!is_array($order) || $order['estado'] !== 'pendiente_pago') {
                throw new HttpException('Order not found or cannot accept a payment report.', 404);
            }
            $pending = $pdo->prepare('SELECT 1 FROM pagos WHERE pedido_id = :id AND estado = \'reportado\' LIMIT 1');
            $pending->execute(['id' => $order['id']]);
            if ($pending->fetchColumn() !== false) {
                throw new HttpException('A payment report is already awaiting review.', 409);
            }

            $manualPending = null;
            if ($order['origen'] === 'manual') {
                $manualPendingQuery = $pdo->prepare(
                    'SELECT id FROM pagos
                     WHERE pedido_id = :order_id AND estado = \'pendiente\'
                     ORDER BY id DESC LIMIT 1 FOR UPDATE'
                );
                $manualPendingQuery->execute(['order_id' => $order['id']]);
                $manualPending = $manualPendingQuery->fetchColumn();
            }

            if ($manualPending !== false && $manualPending !== null) {
                $paymentId = (int) $manualPending;
                $statement = $pdo->prepare(
                    'UPDATE pagos SET metodo = :method, referencia_transaccion = :transaction_reference,
                     comprobante = :receipt, monto = :amount, estado = \'reportado\',
                     fecha_pago = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
                     WHERE id = :id'
                );
                $statement->execute([
                    'method' => $method,
                    'transaction_reference' => $transactionReference,
                    'receipt' => $receiptReference,
                    'amount' => $order['total'],
                    'id' => $paymentId,
                ]);
            } else {
                $statement = $pdo->prepare(
                    'INSERT INTO pagos
                     (pedido_id, metodo, referencia_transaccion, comprobante, monto, estado, fecha_pago)
                     VALUES (:order_id, :method, :transaction_reference, :receipt, :amount, \'reportado\', CURRENT_TIMESTAMP)'
                );
                $statement->execute([
                    'order_id' => $order['id'],
                    'method' => $method,
                    'transaction_reference' => $transactionReference,
                    'receipt' => $receiptReference,
                    'amount' => $order['total'],
                ]);
                $paymentId = (int) $pdo->lastInsertId();
            }
            $schedule = $pdo->prepare(
                'UPDATE pedidos
                 SET fecha_agendamiento = CURRENT_DATE, fecha_entrega_programada = NULL
                 WHERE id = :id'
            );
            $schedule->execute(['id' => $order['id']]);
            $pdo->commit();

            return ['payment_id' => $paymentId, 'status' => 'reportado'];
        } catch (\Throwable $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            PaymentReceiptStorageService::delete($receiptReference);
            throw $exception;
        }
    }

    /** @return array<string, mixed> */
    public static function listOrders(array $query): array
    {
        $page = self::queryInteger($query['page'] ?? null, 1, 100000);
        $perPage = self::queryInteger($query['per_page'] ?? null, 25, 100);
        $where = [];
        $parameters = [];
        if (isset($query['status']) && $query['status'] !== '') {
            if (!in_array($query['status'], self::ORDER_STATES, true)) {
                throw new HttpException('Invalid order status filter.', 422);
            }
            $where[] = 'estado = :status';
            $parameters['status'] = $query['status'];
        }
        if (isset($query['search']) && $query['search'] !== '') {
            $where[] = '(referencia LIKE :search_reference OR email_cliente LIKE :search_email OR nombre_cliente LIKE :search_name)';
            $search = '%' . mb_substr($query['search'], 0, 100) . '%';
            $parameters['search_reference'] = $search;
            $parameters['search_email'] = $search;
            $parameters['search_name'] = $search;
        }
        $clause = $where === [] ? '' : ' WHERE ' . implode(' AND ', $where);
        $pdo = Connection::get();
        $count = $pdo->prepare("SELECT COUNT(*) FROM pedidos{$clause}");
        $count->execute($parameters);
        $total = (int) $count->fetchColumn();
        $queryStatement = $pdo->prepare(
            "SELECT id, referencia, nombre_cliente, email_cliente, estado, requiere_envio,
                    origen, registrado_por,
                    (SELECT u.nombre FROM usuarios u WHERE u.id = pedidos.registrado_por) AS registrado_por_nombre,
                    (SELECT pa.metodo FROM pagos pa WHERE pa.pedido_id = pedidos.id ORDER BY pa.id DESC LIMIT 1) AS metodo_pago,
                    subtotal, costo_envio, envio_por_cotizar, descuento, total, created_at,
                    fecha_agendamiento AS scheduled_date,
                    fecha_entrega_programada AS scheduled_delivery_date,
                    (SELECT GROUP_CONCAT(DISTINCT c.nombre ORDER BY c.nombre SEPARATOR ', ')
                     FROM detalle_pedido dp
                     LEFT JOIN productos p ON p.id = dp.producto_id
                     LEFT JOIN categorias c ON c.id = p.categoria_id
                     WHERE dp.pedido_id = pedidos.id) AS categoria,
                    (SELECT GROUP_CONCAT(DISTINCT dp.nombre_producto ORDER BY dp.nombre_producto SEPARATOR ', ')
                     FROM detalle_pedido dp
                     WHERE dp.pedido_id = pedidos.id) AS productos,
                    (SELECT COALESCE(SUM(dp.cantidad), 0)
                     FROM detalle_pedido dp
                     WHERE dp.pedido_id = pedidos.id) AS cantidad
             FROM pedidos{$clause} ORDER BY created_at DESC, id DESC
             LIMIT {$perPage} OFFSET " . (($page - 1) * $perPage)
        );
        $queryStatement->execute($parameters);

        return [
            'items' => $queryStatement->fetchAll(),
            'pagination' => ['page' => $page, 'per_page' => $perPage, 'total' => $total],
        ];
    }

    /** @return array{reference:string,status:string,payment_status:?string} */
    public static function getPublicOrderStatus(string $reference): array
    {
        $reference = Input::string(['reference' => $reference], 'reference', 40);
        $statement = Connection::get()->prepare(
            'SELECT p.referencia, p.estado,
                    (SELECT pa.estado FROM pagos pa
                     WHERE pa.pedido_id = p.id ORDER BY pa.id DESC LIMIT 1) AS payment_status
             FROM pedidos p WHERE p.referencia = :reference LIMIT 1'
        );
        $statement->execute(['reference' => $reference]);
        $order = $statement->fetch();
        if (!is_array($order)) {
            throw new HttpException('Order not found.', 404);
        }

        return [
            'reference' => $order['referencia'],
            'status' => $order['estado'],
            'payment_status' => $order['payment_status'],
        ];
    }

    /** @return array<string, mixed> */
    public static function listPayments(array $query): array
    {
        $page = self::queryInteger($query['page'] ?? null, 1, 100000);
        $perPage = self::queryInteger($query['per_page'] ?? null, 25, 100);
        $conditions = [];
        $parameters = [];
        if (isset($query['status']) && $query['status'] !== '') {
            if (!in_array($query['status'], ['pendiente', 'reportado', 'aprobado', 'rechazado', 'reembolsado'], true)) {
                throw new HttpException('Invalid payment status filter.', 422);
            }
            $conditions[] = 'pa.estado = :status';
            $parameters['status'] = $query['status'];
        }
        $where = $conditions === [] ? '' : ' WHERE ' . implode(' AND ', $conditions);
        $pdo = Connection::get();
        $count = $pdo->prepare("SELECT COUNT(*) FROM pagos pa{$where}");
        $count->execute($parameters);
        $total = (int) $count->fetchColumn();
        $statement = $pdo->prepare(
            "SELECT pa.id, pa.pedido_id, pe.referencia AS order_reference, pe.nombre_cliente,
                    pa.metodo, pa.referencia_transaccion, pa.monto, pa.estado, pa.observaciones,
                    pa.validado_por, pa.fecha_pago, pa.created_at
             FROM pagos pa JOIN pedidos pe ON pe.id = pa.pedido_id{$where}
             ORDER BY pa.created_at DESC, pa.id DESC
             LIMIT {$perPage} OFFSET " . (($page - 1) * $perPage)
        );
        $statement->execute($parameters);

        return [
            'items' => $statement->fetchAll(),
            'pagination' => ['page' => $page, 'per_page' => $perPage, 'total' => $total],
        ];
    }

    /** @return array<string, mixed> */
    public static function getOrder(int $id): array
    {
        $pdo = Connection::get();
        $orderQuery = $pdo->prepare(
            'SELECT pedidos.*,
                    (SELECT u.nombre FROM usuarios u WHERE u.id = pedidos.registrado_por) AS registrado_por_nombre
             FROM pedidos WHERE id = :id'
        );
        $orderQuery->execute(['id' => $id]);
        $order = $orderQuery->fetch();
        if (!is_array($order)) {
            throw new HttpException('Order not found.', 404);
        }
        $order['scheduled_date'] = $order['fecha_agendamiento'];
        $order['scheduled_delivery_date'] = $order['fecha_entrega_programada'];
        unset($order['fecha_agendamiento'], $order['fecha_entrega_programada']);
        $details = $pdo->prepare(
            'SELECT id, producto_id, variante_id, nombre_producto, nombre_variante, sku_producto,
                    cantidad, precio_unitario, subtotal, atributos_variante, tipo_entrega
             FROM detalle_pedido WHERE pedido_id = :id ORDER BY id'
        );
        $details->execute(['id' => $id]);
        $payments = $pdo->prepare(
            'SELECT id, metodo, referencia_transaccion, monto, estado, observaciones,
                    validado_por, fecha_pago, created_at
             FROM pagos WHERE pedido_id = :id ORDER BY id DESC'
        );
        $payments->execute(['id' => $id]);
        $history = $pdo->prepare(
            'SELECT id, usuario_id, estado_anterior, estado_nuevo, comentario, created_at
             FROM pedido_historial_estados WHERE pedido_id = :id ORDER BY id'
        );
        $history->execute(['id' => $id]);
        $shipping = $pdo->prepare(
            'SELECT id, transportadora, numero_guia, estado, fecha_preparacion, fecha_listo,
                    fecha_despacho, fecha_entrega, observaciones
             FROM envios WHERE pedido_id = :id LIMIT 1'
        );
        $shipping->execute(['id' => $id]);
        $order['items'] = $details->fetchAll();
        $order['payments'] = $payments->fetchAll();
        $order['history'] = $history->fetchAll();
        $order['shipping'] = $shipping->fetch() ?: null;
        $downloads = $pdo->prepare(
            "SELECT pd.id, pd.detalle_pedido_id, df.nombre_original, pd.max_descargas,
                    pd.descargas_realizadas, pd.expira_at, pd.ultima_descarga_at, pd.revocada_at,
                    CASE
                        WHEN pd.revocada_at IS NOT NULL OR pe.estado IN ('cancelado', 'reembolsado') THEN 'revocado'
                        WHEN pd.expira_at <= CURRENT_TIMESTAMP THEN 'expirado'
                        WHEN pd.descargas_realizadas >= pd.max_descargas THEN 'limite_alcanzado'
                        ELSE 'activo'
                    END AS estado
             FROM pedido_descargas pd
             JOIN detalle_pedido dp ON dp.id = pd.detalle_pedido_id
             JOIN producto_archivos_digitales df ON df.id = pd.archivo_id
             JOIN pedidos pe ON pe.id = dp.pedido_id
             WHERE dp.pedido_id = :id ORDER BY pd.id"
        );
        $downloads->execute(['id' => $id]);
        $order['digital_downloads'] = $downloads->fetchAll();

        return $order;
    }

    /** @param array<string, mixed> $input */
    public static function updateScheduledDeliveryDate(int $orderId, array $input): void
    {
        $deliveryDate = self::optionalDate($input, 'scheduled_delivery_date');
        $pdo = Connection::get();
        $pdo->beginTransaction();
        try {
            $query = $pdo->prepare(
                'SELECT fecha_agendamiento FROM pedidos WHERE id = :id FOR UPDATE'
            );
            $query->execute(['id' => $orderId]);
            $scheduledDate = $query->fetchColumn();
            if ($scheduledDate === false) {
                throw new HttpException('No se encontró el pedido.', 404);
            }
            if ($deliveryDate !== null && $scheduledDate === null) {
                throw new HttpException(
                    'La fecha de entrega se puede definir después de registrar el comprobante.',
                    409,
                );
            }
            if ($deliveryDate !== null && $deliveryDate < (string) $scheduledDate) {
                throw new HttpException(
                    'La fecha de entrega no puede ser anterior a la fecha de agendamiento.',
                    422,
                );
            }

            $update = $pdo->prepare(
                'UPDATE pedidos SET fecha_entrega_programada = :delivery_date WHERE id = :id'
            );
            $update->execute(['delivery_date' => $deliveryDate, 'id' => $orderId]);
            $pdo->commit();
        } catch (\Throwable $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $exception;
        }
    }

    /** @return array{status:string,digital_delivery:string,manual_digital_items:int} */
    public static function reviewPayment(int $paymentId, int $userId, bool $approve, ?string $comment): array
    {
        $pdo = Connection::get();
        $pdo->beginTransaction();
        $orderId = 0;
        $hasDigitalDownloads = false;
        $manualDigitalItems = 0;
        try {
            $paymentQuery = $pdo->prepare('SELECT * FROM pagos WHERE id = :id FOR UPDATE');
            $paymentQuery->execute(['id' => $paymentId]);
            $payment = $paymentQuery->fetch();
            if (!is_array($payment)) {
                throw new HttpException('Payment report not found or already reviewed.', 409);
            }

            $orderQuery = $pdo->prepare('SELECT * FROM pedidos WHERE id = :id FOR UPDATE');
            $orderQuery->execute(['id' => $payment['pedido_id']]);
            $order = $orderQuery->fetch();
            if (!is_array($order) || $order['estado'] !== 'pendiente_pago') {
                throw new HttpException('Order cannot accept payment review.', 409);
            }
            $manualPendingPayment = $order['origen'] === 'manual' && $payment['estado'] === 'pendiente';
            if ($payment['estado'] !== 'reportado' && !$manualPendingPayment) {
                throw new HttpException('Payment report not found or already reviewed.', 409);
            }
            $orderId = (int) $order['id'];

            if ($approve) {
                self::decreaseInventoryForOrder($pdo, $orderId, $userId);
                $hasDigitalDownloads = DigitalDownloadsService::grantForOrder(
                    $pdo,
                    $orderId,
                    $paymentId,
                ) !== [];
                $manualDigitalItems = self::countManualDigitalItems($pdo, $orderId);
                $newStatus = 'aprobado';
                $orderStatus = 'pago_confirmado';
            } else {
                $newStatus = 'rechazado';
                $orderStatus = 'pendiente_pago';
            }

            $approvalTimestamp = $approve ? ', fecha_aprobacion = CURRENT_TIMESTAMP' : '';
            $updatePayment = $pdo->prepare(
                'UPDATE pagos SET estado = :status, observaciones = :comment, validado_por = :user_id'
                . $approvalTimestamp . ', updated_at = CURRENT_TIMESTAMP WHERE id = :id'
            );
            $updatePayment->execute([
                'status' => $newStatus,
                'comment' => $comment,
                'user_id' => $userId,
                'id' => $paymentId,
            ]);

            if ($approve) {
                $pdo->prepare('UPDATE pedidos SET estado = :status WHERE id = :id')
                    ->execute(['status' => $orderStatus, 'id' => $orderId]);
                $pdo->prepare(
                    'INSERT INTO pedido_historial_estados
                     (pedido_id, usuario_id, estado_anterior, estado_nuevo, comentario)
                     VALUES (:order_id, :user_id, :old_status, :new_status, :comment)'
                )->execute([
                    'order_id' => $orderId, 'user_id' => $userId,
                    'old_status' => 'pendiente_pago', 'new_status' => $orderStatus,
                    'comment' => 'Pago aprobado',
                ]);
            }

            $pdo->commit();
        } catch (\Throwable $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $exception;
        }

        if ($approve && $hasDigitalDownloads) {
            try {
                DigitalDownloadsService::resendForOrder($orderId);
            } catch (MailDeliveryException $exception) {
                throw new HttpException(
                    'Payment was approved, but the digital download email could not be sent. Retry delivery from the order details.',
                    502,
                    [
                        'payment_status' => 'aprobado',
                        'digital_delivery' => 'failed',
                        'manual_digital_items' => $manualDigitalItems,
                        'order_id' => $orderId,
                        'retry_endpoint' => "/api/v1/admin/orders/{$orderId}/digital-delivery/resend",
                    ],
                    $exception,
                );
            }
        }

        return [
            'status' => $approve ? 'aprobado' : 'rechazado',
            'digital_delivery' => $approve
                ? ($hasDigitalDownloads ? 'sent' : ($manualDigitalItems > 0 ? 'manual_required' : 'not_applicable'))
                : 'not_applicable',
            'manual_digital_items' => $approve ? $manualDigitalItems : 0,
        ];
    }

    public static function changeOrderStatus(int $orderId, int $userId, string $nextStatus, ?string $comment): void
    {
        $allowed = [
            'pago_confirmado' => ['en_preparacion', 'cancelado'],
            'en_preparacion' => ['listo_para_envio', 'cancelado'],
            'listo_para_envio' => ['enviado', 'cancelado'],
            'enviado' => ['entregado'],
        ];
        if (!in_array($nextStatus, self::ORDER_STATES, true)) {
            throw new HttpException('Invalid order status.', 422);
        }
        $pdo = Connection::get();
        $pdo->beginTransaction();
        try {
            $query = $pdo->prepare('SELECT estado, requiere_envio, origen FROM pedidos WHERE id = :id FOR UPDATE');
            $query->execute(['id' => $orderId]);
            $order = $query->fetch();
            if (!is_array($order)) {
                throw new HttpException('Order not found.', 404);
            }
            $current = $order['estado'];
            if ($nextStatus === 'cancelado') {
                self::cancelOrderLocked($pdo, $orderId, $userId, $current, $comment);
            } elseif ($nextStatus === 'reembolsado') {
                self::refundOrderLocked($pdo, $orderId, $userId, $current, $comment);
            } else {
                if ($order['origen'] === 'manual') {
                    if ($current === $nextStatus || $nextStatus === 'pendiente_pago') {
                        throw new HttpException('La transición de estado del pedido manual no es válida.', 409);
                    }
                    if (in_array($current, ['cancelado', 'reembolsado'], true)) {
                        throw new HttpException('No se puede reabrir un pedido cancelado o reembolsado.', 409);
                    }

                    $approved = $pdo->prepare(
                        'SELECT 1 FROM pagos WHERE pedido_id = :id AND estado = \'aprobado\' LIMIT 1 FOR UPDATE'
                    );
                    $approved->execute(['id' => $orderId]);
                    if ($approved->fetchColumn() === false) {
                        throw new HttpException('Aprueba el pago antes de avanzar el pedido manual.', 409);
                    }
                } else {
                    if ((int) $order['requiere_envio'] !== 1) {
                        throw new HttpException('Digital-only orders do not have shipping status transitions.', 409);
                    }
                    if (!in_array($nextStatus, $allowed[$current] ?? [], true)) {
                        throw new HttpException('Invalid order status transition.', 409);
                    }
                }
                $pdo->prepare('UPDATE pedidos SET estado = :status WHERE id = :id')
                    ->execute(['status' => $nextStatus, 'id' => $orderId]);
                $pdo->prepare(
                    'INSERT INTO pedido_historial_estados
                     (pedido_id, usuario_id, estado_anterior, estado_nuevo, comentario)
                     VALUES (:order_id, :user_id, :old_status, :new_status, :comment)'
                )->execute([
                    'order_id' => $orderId, 'user_id' => $userId, 'old_status' => $current,
                    'new_status' => $nextStatus, 'comment' => $comment,
                ]);
                self::syncShippingState($pdo, $orderId, $nextStatus);
            }
            $pdo->commit();
        } catch (\Throwable $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $exception;
        }
    }

    public static function updateShipping(int $orderId, int $userId, array $input): void
    {
        $carrier = Input::string($input, 'carrier', 120, false);
        $tracking = Input::string($input, 'tracking_number', 120, false);
        $observations = Input::string($input, 'observations', 65535, false);
        $requestedStatus = $input['status'] ?? null;
        $map = [
            'en_preparacion' => 'en_preparacion',
            'listo_para_envio' => 'listo_para_envio',
            'enviado' => 'enviado',
            'entregado' => 'entregado',
        ];
        if (!is_string($requestedStatus) || !isset($map[$requestedStatus])) {
            throw new HttpException('Invalid shipping status.', 422);
        }
        $pdo = Connection::get();
        $pdo->beginTransaction();
        try {
            $orderQuery = $pdo->prepare('SELECT estado, requiere_envio FROM pedidos WHERE id = :id FOR UPDATE');
            $orderQuery->execute(['id' => $orderId]);
            $order = $orderQuery->fetch();
            if (!is_array($order)) {
                throw new HttpException('Order not found.', 404);
            }
            $current = $order['estado'];
            if ((int) $order['requiere_envio'] !== 1) {
                throw new HttpException('This order does not require shipping.', 409);
            }
            $allowed = [
                'pago_confirmado' => ['en_preparacion'],
                'en_preparacion' => ['listo_para_envio'],
                'listo_para_envio' => ['enviado'],
                'enviado' => ['entregado'],
            ];
            if (!in_array($requestedStatus, $allowed[$current] ?? [], true)) {
                throw new HttpException('Invalid shipping status transition.', 409);
            }

            $dateColumn = match ($requestedStatus) {
                'en_preparacion' => 'fecha_preparacion',
                'listo_para_envio' => 'fecha_listo',
                'enviado' => 'fecha_despacho',
                'entregado' => 'fecha_entrega',
            };
            $shippingStatus = $requestedStatus === 'enviado' ? 'despachado' : $requestedStatus;
            $shippingQuery = $pdo->prepare('SELECT id FROM envios WHERE pedido_id = :id FOR UPDATE');
            $shippingQuery->execute(['id' => $orderId]);
            if ($shippingQuery->fetchColumn() === false) {
                throw new HttpException('Shipping record not found.', 404);
            }
            $pdo->prepare(
                'UPDATE pedidos SET estado = :status WHERE id = :id'
            )->execute(['status' => $requestedStatus, 'id' => $orderId]);
            $pdo->prepare(
                'INSERT INTO pedido_historial_estados
                 (pedido_id, usuario_id, estado_anterior, estado_nuevo, comentario)
                 VALUES (:order_id, :user_id, :old_status, :new_status, :comment)'
            )->execute([
                'order_id' => $orderId, 'user_id' => $userId, 'old_status' => $current,
                'new_status' => $requestedStatus, 'comment' => $observations,
            ]);
            $update = $pdo->prepare(
                "UPDATE envios SET transportadora = COALESCE(:carrier, transportadora),
                 numero_guia = COALESCE(:tracking, numero_guia),
                 observaciones = COALESCE(:observations, observaciones),
                 estado = :shipping_status, {$dateColumn} = CURRENT_TIMESTAMP
                 WHERE pedido_id = :order_id"
            );
            $update->execute([
                'carrier' => $carrier, 'tracking' => $tracking, 'observations' => $observations,
                'shipping_status' => $shippingStatus, 'order_id' => $orderId,
            ]);
            $pdo->commit();
        } catch (\Throwable $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $exception;
        }
    }

    /** @return array<string, mixed> */
    public static function paymentReceipt(int $paymentId): array
    {
        $statement = Connection::get()->prepare('SELECT comprobante FROM pagos WHERE id = :id');
        $statement->execute(['id' => $paymentId]);
        $receiptReference = $statement->fetchColumn();
        if (!is_string($receiptReference) || $receiptReference === '') {
            throw new HttpException('No se encontró el comprobante de pago.', 404);
        }

        return PaymentReceiptStorageService::retrieve($receiptReference);
    }

    private static function decreaseInventoryForOrder(PDO $pdo, int $orderId, int $userId): void
    {
        $details = $pdo->prepare(
            'SELECT producto_id, variante_id, nombre_producto, cantidad, tipo_entrega
             FROM detalle_pedido WHERE pedido_id = :id ORDER BY producto_id, variante_id'
        );
        $details->execute(['id' => $orderId]);
        $lines = $details->fetchAll();

        foreach ($lines as $line) {
            if ($line['tipo_entrega'] === 'digital') {
                continue;
            }
            if ($line['producto_id'] === null) {
                continue;
            }
            $product = self::lockProduct($pdo, (int) $line['producto_id']);
            if ((int) $product['controlar_stock'] !== 1) {
                continue;
            }

            if ($line['variante_id'] !== null) {
                $stockQuery = $pdo->prepare(
                    'SELECT id, producto_id, stock FROM producto_variantes WHERE id = :id FOR UPDATE'
                );
                $stockQuery->execute(['id' => $line['variante_id']]);
                $stockRow = $stockQuery->fetch();
                if (!is_array($stockRow) || (int) $stockRow['producto_id'] !== (int) $line['producto_id']) {
                    throw new HttpException('A variant in this order no longer exists.', 409);
                }
                self::applyStockChange(
                    $pdo, (int) $line['producto_id'], (int) $line['variante_id'], $userId, $orderId,
                    'venta_aprobada', (int) $line['cantidad'], (int) $stockRow['stock'], false, $line['nombre_producto'],
                );
            } else {
                if ($product['modo_inventario'] !== 'simple') {
                    throw new HttpException('Inventory mode does not match the order snapshot.', 409);
                }
                self::applyStockChange(
                    $pdo, (int) $line['producto_id'], null, $userId, $orderId,
                    'venta_aprobada', (int) $line['cantidad'], (int) $product['stock'], false, $line['nombre_producto'],
                );
            }
        }
    }

    private static function cancelOrderLocked(PDO $pdo, int $orderId, int $userId, string $current, ?string $comment): void
    {
        if (!in_array($current, ['pendiente_pago', 'pago_confirmado', 'en_preparacion', 'listo_para_envio'], true)) {
            throw new HttpException('This order can no longer be cancelled.', 409);
        }
        if ($current !== 'pendiente_pago') {
            $approved = $pdo->prepare('SELECT 1 FROM pagos WHERE pedido_id = :id AND estado = \'aprobado\' LIMIT 1');
            $approved->execute(['id' => $orderId]);
            if ($approved->fetchColumn() !== false) {
                self::restoreInventoryForOrder($pdo, $orderId, $userId);
            }
        }
        $pdo->prepare('UPDATE pedidos SET estado = \'cancelado\' WHERE id = :id')->execute(['id' => $orderId]);
        $pdo->prepare('UPDATE envios SET estado = \'cancelado\' WHERE pedido_id = :id')->execute(['id' => $orderId]);
        DigitalDownloadsService::revokeForOrder($pdo, $orderId);
        $pdo->prepare(
            'INSERT INTO pedido_historial_estados
             (pedido_id, usuario_id, estado_anterior, estado_nuevo, comentario)
             VALUES (:order_id, :user_id, :old_status, \'cancelado\', :comment)'
        )->execute([
            'order_id' => $orderId, 'user_id' => $userId,
            'old_status' => $current, 'comment' => $comment ?? 'Pedido cancelado',
        ]);
    }

    private static function refundOrderLocked(PDO $pdo, int $orderId, int $userId, string $current, ?string $comment): void
    {
        $paidStates = ['pago_confirmado', 'en_preparacion', 'listo_para_envio', 'enviado', 'entregado', 'cancelado'];
        if (!in_array($current, $paidStates, true)) {
            throw new HttpException('Only paid orders can be marked as refunded.', 409);
        }
        $approved = $pdo->prepare(
            'SELECT 1 FROM pagos WHERE pedido_id = :id AND estado = \'aprobado\' LIMIT 1 FOR UPDATE'
        );
        $approved->execute(['id' => $orderId]);
        if ($approved->fetchColumn() === false) {
            throw new HttpException('An approved payment is required before refunding an order.', 409);
        }

        if (in_array($current, ['pago_confirmado', 'en_preparacion', 'listo_para_envio'], true)) {
            self::restoreInventoryForOrder($pdo, $orderId, $userId);
            $pdo->prepare('UPDATE envios SET estado = \'cancelado\' WHERE pedido_id = :id')
                ->execute(['id' => $orderId]);
        }
        $pdo->prepare(
            'UPDATE pagos SET estado = \'reembolsado\', validado_por = :user_id,
             observaciones = COALESCE(:comment, observaciones), updated_at = CURRENT_TIMESTAMP
             WHERE pedido_id = :order_id AND estado = \'aprobado\''
        )->execute(['user_id' => $userId, 'comment' => $comment, 'order_id' => $orderId]);
        $pdo->prepare('UPDATE pedidos SET estado = \'reembolsado\' WHERE id = :id')
            ->execute(['id' => $orderId]);
        DigitalDownloadsService::revokeForOrder($pdo, $orderId);
        $pdo->prepare(
            'INSERT INTO pedido_historial_estados
             (pedido_id, usuario_id, estado_anterior, estado_nuevo, comentario)
             VALUES (:order_id, :user_id, :old_status, \'reembolsado\', :comment)'
        )->execute([
            'order_id' => $orderId,
            'user_id' => $userId,
            'old_status' => $current,
            'comment' => $comment ?? 'Pedido reembolsado',
        ]);
    }

    private static function restoreInventoryForOrder(PDO $pdo, int $orderId, int $userId): void
    {
        $details = $pdo->prepare(
            'SELECT producto_id, variante_id, nombre_producto, cantidad, tipo_entrega
             FROM detalle_pedido WHERE pedido_id = :id ORDER BY producto_id, variante_id'
        );
        $details->execute(['id' => $orderId]);
        $saleMovement = $pdo->prepare(
            'SELECT cantidad FROM movimientos_inventario
             WHERE pedido_id = :order_id AND producto_id = :product_id
               AND variante_id <=> :variant_id AND tipo = \'venta_aprobada\'
             LIMIT 1 FOR UPDATE'
        );
        foreach ($details->fetchAll() as $line) {
            if ($line['tipo_entrega'] === 'digital') {
                continue;
            }
            if ($line['producto_id'] === null) {
                continue;
            }
            $saleMovement->execute([
                'order_id' => $orderId,
                'product_id' => $line['producto_id'],
                'variant_id' => $line['variante_id'],
            ]);
            $soldQuantity = $saleMovement->fetchColumn();
            if ($soldQuantity === false) {
                continue;
            }

            $product = self::lockProduct($pdo, (int) $line['producto_id']);
            if ($line['variante_id'] !== null) {
                $query = $pdo->prepare('SELECT producto_id, stock FROM producto_variantes WHERE id = :id FOR UPDATE');
                $query->execute(['id' => $line['variante_id']]);
                $row = $query->fetch();
                if (!is_array($row) || (int) $row['producto_id'] !== (int) $line['producto_id']) {
                    throw new HttpException('A variant in this order no longer exists.', 409);
                }
                $stock = (int) $row['stock'];
            } else {
                $stock = (int) $product['stock'];
            }
            self::applyStockChange(
                $pdo, (int) $line['producto_id'], $line['variante_id'] === null ? null : (int) $line['variante_id'],
                $userId, $orderId, 'devolucion_pedido', (int) $soldQuantity, $stock, true, $line['nombre_producto'],
            );
        }
    }

    private static function applyStockChange(
        PDO $pdo,
        int $productId,
        ?int $variantId,
        int $userId,
        int $orderId,
        string $type,
        int $quantity,
        int $oldStock,
        bool $increase,
        string $productName,
    ): void {
        $newStock = $increase ? $oldStock + $quantity : $oldStock - $quantity;
        if ($newStock < 0) {
            throw new HttpException("Insufficient stock for {$productName}.", 409);
        }
        if ($newStock > 4294967295) {
            throw new HttpException("Inventory change exceeds the valid stock range for {$productName}.", 409);
        }
        if ($variantId === null) {
            $update = $pdo->prepare('UPDATE productos SET stock = :stock WHERE id = :id');
            $update->execute(['stock' => $newStock, 'id' => $productId]);
        } else {
            $update = $pdo->prepare('UPDATE producto_variantes SET stock = :stock WHERE id = :id');
            $update->execute(['stock' => $newStock, 'id' => $variantId]);
        }
        $movement = $pdo->prepare(
            'INSERT INTO movimientos_inventario
             (producto_id, variante_id, usuario_id, tipo, cantidad, stock_anterior, stock_nuevo, referencia, observaciones, pedido_id)
             VALUES (:product_id, :variant_id, :user_id, :type, :quantity, :old_stock, :new_stock, :reference, :notes, :order_id)'
        );
        $movement->execute([
            'product_id' => $productId, 'variant_id' => $variantId, 'user_id' => $userId, 'type' => $type,
            'quantity' => $quantity, 'old_stock' => $oldStock, 'new_stock' => $newStock,
            'reference' => 'PEDIDO-' . $orderId,
            'notes' => $increase ? 'Devolución por cancelación o reembolso' : 'Descuento por aprobación de pago',
            'order_id' => $orderId,
        ]);
    }

    /** @return array<string, mixed> */
    private static function lockProduct(PDO $pdo, int $productId): array
    {
        $query = $pdo->prepare(
            'SELECT id, controlar_stock, stock, modo_inventario, tipo_entrega
             FROM productos WHERE id = :id FOR UPDATE'
        );
        $query->execute(['id' => $productId]);
        $product = $query->fetch();
        if (!is_array($product)) {
            throw new HttpException('A product in this order no longer exists.', 409);
        }

        return $product;
    }

    private static function countManualDigitalItems(PDO $pdo, int $orderId): int
    {
        $query = $pdo->prepare(
            'SELECT COUNT(*) FROM detalle_pedido
             WHERE pedido_id = :order_id AND producto_id IS NULL AND tipo_entrega = \'digital\''
        );
        $query->execute(['order_id' => $orderId]);

        return (int) $query->fetchColumn();
    }

    /** @param list<array<string, mixed>> $items
     *  @return list<array{
     *      type:'catalog',product_id:int,variant_id:?int,quantity:int
     *  }|array{
     *      type:'custom',product_id:null,variant_id:null,quantity:int,name:string,sku:?string,
     *      unit_price_cents:int,delivery_type:'fisico'|'digital'
     *  }>
     */
    private static function normalizeItems(array $items, bool $allowCustom): array
    {
        $catalogItems = [];
        $customItems = [];
        foreach ($items as $item) {
            if (!is_array($item)) {
                throw new HttpException('Each item must be an object.', 422);
            }
            $type = $item['type'] ?? 'catalog';
            if (!is_string($type) || !in_array($type, ['catalog', 'custom'], true)) {
                throw new HttpException('Item type must be catalog or custom.', 422);
            }
            if ($type === 'custom') {
                if (!$allowCustom) {
                    throw new HttpException('Custom items are only allowed for manual orders.', 422);
                }
                $name = Input::string($item, 'name', 255);
                $sku = Input::string($item, 'sku', 80, false);
                $unitPriceCents = Input::moneyCents($item, 'unit_price');
                if ($unitPriceCents === null) {
                    throw new HttpException('Field unit_price is required.', 422);
                }
                $deliveryType = Input::string($item, 'delivery_type', 20);
                if (!in_array($deliveryType, ['fisico', 'digital'], true)) {
                    throw new HttpException('Custom item delivery_type must be fisico or digital.', 422);
                }
                $customItems[] = [
                    'type' => 'custom',
                    'product_id' => null,
                    'variant_id' => null,
                    'quantity' => Input::integer($item, 'quantity', 1, 99),
                    'name' => $name,
                    'sku' => $sku === '' ? null : $sku,
                    'unit_price_cents' => $unitPriceCents,
                    'delivery_type' => $deliveryType,
                ];
                continue;
            }

            $productId = Input::id($item, 'product_id');
            $variantId = null;
            if (isset($item['variant_id']) && $item['variant_id'] !== '') {
                $variantId = Input::id($item, 'variant_id');
            }
            $quantity = Input::integer($item, 'quantity', 1, 999);
            $key = $productId . ':' . ($variantId ?? 0);
            if (isset($catalogItems[$key])) {
                $catalogItems[$key]['quantity'] += $quantity;
                if ($catalogItems[$key]['quantity'] > 999) {
                    throw new HttpException('Combined item quantity exceeds the allowed limit.', 422);
                }
            } else {
                $catalogItems[$key] = [
                    'type' => 'catalog',
                    'product_id' => $productId,
                    'variant_id' => $variantId,
                    'quantity' => $quantity,
                ];
            }
        }
        usort(
            $catalogItems,
            static fn (array $a, array $b): int => [$a['product_id'], $a['variant_id'] ?? 0]
                <=> [$b['product_id'], $b['variant_id'] ?? 0],
        );

        return [...array_values($catalogItems), ...$customItems];
    }

    /** @param list<array<string, mixed>> $tiers */
    private static function quantityTierPrice(array $tiers, int $quantity): ?string
    {
        foreach ($tiers as $tier) {
            if (
                $quantity >= (int) $tier['cantidad_desde']
                && ($tier['cantidad_hasta'] === null || $quantity <= (int) $tier['cantidad_hasta'])
            ) {
                return (string) $tier['precio_unitario'];
            }
        }

        return null;
    }

    private static function productPriceCents(array $product): int
    {
        $base = Input::centsFromDatabase($product['precio']);
        if ($product['precio_oferta'] !== null) {
            $offer = Input::centsFromDatabase($product['precio_oferta']);
            if ($offer < $base) {
                return $offer;
            }
        }

        return $base;
    }

    private static function findOrCreateCustomer(
        PDO $pdo,
        string $name,
        ?string $lastName,
        string $email,
        string $phone,
        ?string $document,
    ): int {
        $find = $pdo->prepare('SELECT id FROM clientes WHERE LOWER(email) = :email ORDER BY id LIMIT 1 FOR UPDATE');
        $find->execute(['email' => $email]);
        $id = $find->fetchColumn();
        if ($id !== false) {
            return (int) $id;
        }

        $insert = $pdo->prepare(
            'INSERT INTO clientes (nombre, apellidos, email, telefono, documento)
             VALUES (:name, :last_name, :email, :phone, :document)'
        );
        $insert->execute([
            'name' => $name, 'last_name' => $lastName, 'email' => $email,
            'phone' => $phone, 'document' => $document,
        ]);

        return (int) $pdo->lastInsertId();
    }

    private static function publicConfig(string $key): ?string
    {
        $statement = Connection::get()->prepare('SELECT valor FROM configuracion WHERE clave = :key');
        $statement->execute(['key' => $key]);
        $value = $statement->fetchColumn();

        return is_string($value) ? $value : null;
    }

    private static function syncShippingState(PDO $pdo, int $orderId, string $orderStatus): void
    {
        $values = [
            'en_preparacion' => ['en_preparacion', 'fecha_preparacion'],
            'listo_para_envio' => ['listo_para_envio', 'fecha_listo'],
            'enviado' => ['despachado', 'fecha_despacho'],
            'entregado' => ['entregado', 'fecha_entrega'],
        ];
        if (!isset($values[$orderStatus])) {
            return;
        }
        [$shippingStatus, $dateColumn] = $values[$orderStatus];
        $pdo->prepare(
            "UPDATE envios SET estado = :status, {$dateColumn} = CURRENT_TIMESTAMP WHERE pedido_id = :id"
        )->execute(['status' => $shippingStatus, 'id' => $orderId]);
    }

    private static function queryInteger(?string $value, int $default, int $max): int
    {
        if ($value === null || $value === '') {
            return $default;
        }
        $number = filter_var($value, FILTER_VALIDATE_INT);
        if ($number === false || $number < 1 || $number > $max) {
            throw new HttpException('Invalid pagination value.', 422);
        }

        return $number;
    }

    /** @param array<string, mixed> $input */
    private static function optionalDate(array $input, string $key): ?string
    {
        $rawValue = $input[$key] ?? null;
        if ($rawValue === null || $rawValue === '') {
            return null;
        }

        $value = Input::string($input, $key, 10, false);
        if ($value === null) {
            return null;
        }

        $date = \DateTimeImmutable::createFromFormat('!Y-m-d', $value);
        $errors = \DateTimeImmutable::getLastErrors();
        if (
            $date === false
            || ($errors !== false && ($errors['warning_count'] > 0 || $errors['error_count'] > 0))
            || $date->format('Y-m-d') !== $value
        ) {
            throw new HttpException("Field {$key} must be a valid date in YYYY-MM-DD format.", 422);
        }

        return $value;
    }
}
