<?php

declare(strict_types=1);

namespace DesignLila\Catalog;

use DesignLila\Database\Connection;
use DesignLila\Support\HttpException;
use DesignLila\Support\Input;
use PDO;

final class QuantityPricingService
{
    /** @return array{updated:bool} */
    public static function save(int $productId, array $input): array
    {
        $tiers = $input['tiers'] ?? null;
        if (!is_array($tiers) || !array_is_list($tiers) || $tiers === [] || count($tiers) > 100) {
            throw new HttpException('Los tramos deben ser una lista de 1 a 100 registros.', 422);
        }

        $normalizedTiers = [];
        $expectedFrom = 1;
        $lastIndex = count($tiers) - 1;
        foreach ($tiers as $index => $tier) {
            if (!is_array($tier)) {
                throw new HttpException('Cada tramo debe ser un objeto.', 422);
            }

            $from = Input::integer($tier, 'quantity_from', 1, 999);
            if ($from !== $expectedFrom) {
                throw new HttpException('Los tramos deben ser consecutivos y comenzar en 1 unidad.', 422);
            }

            $rawTo = $tier['quantity_to'] ?? null;
            $to = $rawTo === null || $rawTo === ''
                ? null
                : Input::integer($tier, 'quantity_to', $from, 999);
            if (($to === null) !== ($index === $lastIndex)) {
                throw new HttpException('Solo el último tramo puede quedar abierto y debe cubrir las cantidades siguientes.', 422);
            }

            $unitPrice = Input::moneyCents($tier, 'unit_price');
            if ($unitPrice === null) {
                throw new HttpException('El precio unitario es obligatorio.', 422);
            }

            $normalizedTiers[] = [
                'quantity_from' => $from,
                'quantity_to' => $to,
                'unit_price' => Input::moneyFromCents($unitPrice),
            ];
            if ($to !== null) {
                $expectedFrom = $to + 1;
            }
        }

        $pdo = Connection::get();
        $pdo->beginTransaction();
        try {
            self::lockProduct($pdo, $productId);
            $discountQuery = $pdo->prepare(
                'SELECT 1 FROM producto_descuentos_cantidad
                 WHERE producto_id = :product_id LIMIT 1 FOR UPDATE'
            );
            $discountQuery->execute(['product_id' => $productId]);
            if ($discountQuery->fetchColumn() !== false) {
                throw new HttpException(
                    'Este producto ya tiene un descuento por porcentaje aplicado. Desactívalo en el módulo Descuentos por cantidad para configurar precios por cantidad.',
                    409,
                );
            }

            $pdo->prepare(
                'DELETE FROM producto_precios_cantidad WHERE producto_id = :product_id'
            )->execute(['product_id' => $productId]);
            $insert = $pdo->prepare(
                'INSERT INTO producto_precios_cantidad
                 (producto_id, cantidad_desde, cantidad_hasta, precio_unitario)
                 VALUES (:product_id, :quantity_from, :quantity_to, :unit_price)'
            );
            foreach ($normalizedTiers as $tier) {
                $insert->execute([
                    'product_id' => $productId,
                    'quantity_from' => $tier['quantity_from'],
                    'quantity_to' => $tier['quantity_to'],
                    'unit_price' => $tier['unit_price'],
                ]);
            }
            $pdo->commit();

            return ['updated' => true];
        } catch (\Throwable $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $exception;
        }
    }

    /** @return array{deleted:bool} */
    public static function delete(int $productId): array
    {
        $pdo = Connection::get();
        $pdo->beginTransaction();
        try {
            self::lockProduct($pdo, $productId);
            $statement = $pdo->prepare(
                'DELETE FROM producto_precios_cantidad WHERE producto_id = :product_id'
            );
            $statement->execute(['product_id' => $productId]);
            $pdo->commit();

            return ['deleted' => true];
        } catch (\Throwable $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $exception;
        }
    }

    private static function lockProduct(PDO $pdo, int $productId): void
    {
        $statement = $pdo->prepare('SELECT id FROM productos WHERE id = :id FOR UPDATE');
        $statement->execute(['id' => $productId]);
        if ($statement->fetchColumn() === false) {
            throw new HttpException('Product not found.', 404);
        }
    }
}
