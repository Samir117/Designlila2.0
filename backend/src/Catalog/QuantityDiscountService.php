<?php

declare(strict_types=1);

namespace DesignLila\Catalog;

use DesignLila\Database\Connection;
use DesignLila\Support\HttpException;
use DesignLila\Support\Input;
use PDO;

final class QuantityDiscountService
{
    /** @return array{updated:bool} */
    public static function save(int $productId, array $input): array
    {
        $percentage = Input::string($input, 'percentage', 6);
        if (!preg_match('/^(0|[1-9][0-9]?)(?:\.([0-9]{1,2}))?$/D', $percentage, $matches)) {
            throw new HttpException('Field percentage must be between 0.01 and 99.99.', 422);
        }

        $percentageBasisPoints = ((int) $matches[1] * 100)
            + (int) str_pad($matches[2] ?? '', 2, '0');
        if ($percentageBasisPoints < 1 || $percentageBasisPoints > 9999) {
            throw new HttpException('Field percentage must be between 0.01 and 99.99.', 422);
        }
        $percentage = $matches[1] . '.' . str_pad($matches[2] ?? '', 2, '0');
        $minimumQuantity = Input::integer($input, 'minimum_quantity', 2, 99);

        $pdo = Connection::get();
        $pdo->beginTransaction();
        try {
            self::lockProduct($pdo, $productId);
            $tierQuery = $pdo->prepare(
                'SELECT 1 FROM producto_precios_cantidad
                 WHERE producto_id = :product_id LIMIT 1 FOR UPDATE'
            );
            $tierQuery->execute(['product_id' => $productId]);
            if ($tierQuery->fetchColumn() !== false) {
                throw new HttpException(
                    'Este producto ya tiene precios por cantidad aplicados. Desactívalos en el módulo Precios por cantidad para configurar un descuento por porcentaje.',
                    409,
                );
            }

            $statement = $pdo->prepare(
                'INSERT INTO producto_descuentos_cantidad (producto_id, porcentaje, cantidad_minima)
                 VALUES (:product_id, :percentage, :minimum_quantity)
                 ON DUPLICATE KEY UPDATE
                    porcentaje = VALUES(porcentaje),
                    cantidad_minima = VALUES(cantidad_minima)'
            );
            $statement->execute([
                'product_id' => $productId,
                'percentage' => $percentage,
                'minimum_quantity' => $minimumQuantity,
            ]);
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
                'DELETE FROM producto_descuentos_cantidad WHERE producto_id = :product_id'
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
