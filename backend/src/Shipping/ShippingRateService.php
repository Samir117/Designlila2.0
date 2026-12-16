<?php

declare(strict_types=1);

namespace DesignLila\Shipping;

use DesignLila\Database\Connection;
use DesignLila\Support\HttpException;
use DesignLila\Support\Input;
use PDOException;

final class ShippingRateService
{
    /** @return list<array{id: string, city: string, department: string, shipping_cost: ?string, rate_type: 'fixed'|'carrier_quote'}> */
    public static function publicRates(): array
    {
        $rows = Connection::get()->query(
            'SELECT m.codigo_municipio AS id, m.municipio AS city,
                    m.departamento AS department, r.costo AS shipping_cost,
                    CASE WHEN r.id IS NULL THEN \'carrier_quote\' ELSE \'fixed\' END AS rate_type
             FROM municipios_colombia m
             LEFT JOIN tarifas_envio_ciudad r
               ON r.ciudad COLLATE utf8mb4_unicode_ci = m.municipio COLLATE utf8mb4_unicode_ci
              AND r.departamento COLLATE utf8mb4_unicode_ci = m.departamento COLLATE utf8mb4_unicode_ci
              AND r.estado = 1
             ORDER BY m.departamento, m.municipio'
        )->fetchAll();

        return array_map(self::normalizePublicRow(...), $rows);
    }

    /** @return list<array{id: int, city: string, department: string, shipping_cost: string, active: int}> */
    public static function adminRates(): array
    {
        $rows = Connection::get()->query(
            'SELECT id, ciudad AS city, departamento AS department,
                    costo AS shipping_cost, estado AS active
             FROM tarifas_envio_ciudad
             ORDER BY departamento, ciudad'
        )->fetchAll();

        return array_map(self::normalizeRow(...), $rows);
    }

    /** @return array{id: int, city: string, department: string, shipping_cost: string, active: int} */
    public static function save(array $input, ?int $id = null): array
    {
        $city = self::normalizeLocation(Input::string($input, 'city', 100) ?? '');
        $department = self::normalizeLocation(Input::string($input, 'department', 100) ?? '');
        $cents = Input::moneyCents($input, 'shipping_cost');
        if ($cents === null) {
            throw new HttpException('El costo de envío es obligatorio.', 422);
        }
        $cost = Input::moneyFromCents($cents);
        $pdo = Connection::get();

        try {
            if ($id === null) {
                $active = (int) Input::boolean($input, 'active', true);
                $statement = $pdo->prepare(
                    'INSERT INTO tarifas_envio_ciudad (ciudad, departamento, costo, estado)
                     VALUES (:city, :department, :cost, :active)'
                );
                $statement->execute([
                    'city' => $city,
                    'department' => $department,
                    'cost' => $cost,
                    'active' => $active,
                ]);
                $id = (int) $pdo->lastInsertId();
            } else {
                $exists = $pdo->prepare('SELECT id FROM tarifas_envio_ciudad WHERE id = :id');
                $exists->execute(['id' => $id]);
                if ($exists->fetchColumn() === false) {
                    throw new HttpException('No se encontró la tarifa de envío solicitada.', 404);
                }

                $statement = $pdo->prepare(
                    'UPDATE tarifas_envio_ciudad
                     SET ciudad = :city, departamento = :department, costo = :cost
                     WHERE id = :id'
                );
                $statement->execute([
                    'city' => $city,
                    'department' => $department,
                    'cost' => $cost,
                    'id' => $id,
                ]);
            }
        } catch (PDOException $exception) {
            if (($exception->errorInfo[0] ?? (string) $exception->getCode()) === '23000') {
                throw new HttpException(
                    'Ya existe una tarifa de envío para esta ciudad y este departamento.',
                    409,
                    previous: $exception,
                );
            }

            throw $exception;
        }

        $statement = $pdo->prepare(
            'SELECT id, ciudad AS city, departamento AS department,
                    costo AS shipping_cost, estado AS active
             FROM tarifas_envio_ciudad WHERE id = :id'
        );
        $statement->execute(['id' => $id]);
        $row = $statement->fetch();
        if (!is_array($row)) {
            throw new HttpException('No se pudo cargar la tarifa de envío guardada.', 500);
        }

        return self::normalizeRow($row);
    }

    /** @param array<string, mixed> $input
     *  @return array{id: int, city: string, department: string, shipping_cost: string, active: int}
     */
    public static function cambiarEstado(int $id, array $input): array
    {
        if (!array_key_exists('active', $input)) {
            throw new HttpException('El estado de la tarifa es obligatorio.', 422);
        }

        $active = Input::boolean($input, 'active');
        $pdo = Connection::get();
        $statement = $pdo->prepare(
            'UPDATE tarifas_envio_ciudad SET estado = :active WHERE id = :id'
        );
        $statement->execute([
            'active' => (int) $active,
            'id' => $id,
        ]);

        $statement = $pdo->prepare(
            'SELECT id, ciudad AS city, departamento AS department,
                    costo AS shipping_cost, estado AS active
             FROM tarifas_envio_ciudad WHERE id = :id'
        );
        $statement->execute(['id' => $id]);
        $row = $statement->fetch();
        if (!is_array($row)) {
            throw new HttpException('No se encontró la tarifa de envío solicitada.', 404);
        }

        return self::normalizeRow($row);
    }

    /** @return array{cost_cents: int, quote_pending: bool} */
    public static function resolveDestination(string $city, string $department, bool $allowUnknown = false): array
    {
        $city = self::normalizeLocation($city);
        $department = self::normalizeLocation($department);
        $pdo = Connection::get();
        $statement = $pdo->prepare(
            'SELECT costo FROM tarifas_envio_ciudad
             WHERE ciudad = :city AND departamento = :department AND estado = 1
             LIMIT 1'
        );
        $statement->execute(['city' => $city, 'department' => $department]);
        $cost = $statement->fetchColumn();

        if (is_string($cost) || is_int($cost)) {
            return [
                'cost_cents' => Input::centsFromDatabase($cost),
                'quote_pending' => false,
            ];
        }

        $destination = $pdo->prepare(
            'SELECT 1 FROM municipios_colombia
             WHERE municipio = :city AND departamento = :department
             LIMIT 1'
        );
        $destination->execute(['city' => $city, 'department' => $department]);
        if ($destination->fetchColumn() === false && !$allowUnknown) {
            throw new HttpException(
                'La ciudad y el departamento seleccionados no son un destino válido de Colombia.',
                422,
            );
        }

        return ['cost_cents' => 0, 'quote_pending' => true];
    }

    /** @param array<string, mixed> $row
     *  @return array{id: string, city: string, department: string, shipping_cost: ?string, rate_type: 'fixed'|'carrier_quote'}
     */
    private static function normalizePublicRow(array $row): array
    {
        $rateType = (string) $row['rate_type'];
        if (!in_array($rateType, ['fixed', 'carrier_quote'], true)) {
            throw new HttpException('No se pudo interpretar el tipo de tarifa de envío.', 500);
        }

        return [
            'id' => (string) $row['id'],
            'city' => (string) $row['city'],
            'department' => (string) $row['department'],
            'shipping_cost' => $row['shipping_cost'] === null ? null : (string) $row['shipping_cost'],
            'rate_type' => $rateType,
        ];
    }

    /** @param array<string, mixed> $row
     *  @return array{id: int, city: string, department: string, shipping_cost: string, active?: int}
     */
    private static function normalizeRow(array $row): array
    {
        $normalized = [
            'id' => (int) $row['id'],
            'city' => (string) $row['city'],
            'department' => (string) $row['department'],
            'shipping_cost' => (string) $row['shipping_cost'],
        ];
        if (array_key_exists('active', $row)) {
            $normalized['active'] = (int) $row['active'];
        }

        return $normalized;
    }

    private static function normalizeLocation(string $value): string
    {
        $normalized = preg_replace('/\s+/u', ' ', trim($value));
        if (!is_string($normalized) || $normalized === '') {
            throw new HttpException('La ciudad y el departamento son obligatorios.', 422);
        }

        return $normalized;
    }
}
