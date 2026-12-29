<?php

declare(strict_types=1);

namespace DesignLila\Database;

use PDO;
use PDOException;

final class UniqueConstraintConflict
{
    private const FIELD_LABELS = [
        'archivo_id' => 'archivo',
        'ciudad' => 'ciudad',
        'correo' => 'correo electrónico',
        'departamento' => 'departamento',
        'detalle_pedido_id' => 'detalle del pedido',
        'email' => 'correo electrónico',
        'municipio' => 'municipio',
        'producto_id' => 'producto',
        'sku' => 'SKU',
        'slug' => 'URL (slug)',
        'token_hash' => 'token',
    ];

    public static function message(PDO $pdo, PDOException $exception): ?string
    {
        if ((int) ($exception->errorInfo[1] ?? 0) !== 1062) {
            return null;
        }

        $driverMessage = (string) ($exception->errorInfo[2] ?? $exception->getMessage());
        if (!preg_match("/for key ['\"`]([^'\"`]+)['\"`]/i", $driverMessage, $matches)) {
            return null;
        }

        $keyParts = explode('.', $matches[1]);
        $indexName = array_pop($keyParts);
        $tableName = $keyParts === [] ? null : array_pop($keyParts);
        $query = 'SELECT table_name, column_name
            FROM information_schema.statistics
            WHERE table_schema = DATABASE() AND index_name = :index_name';
        $parameters = ['index_name' => $indexName];

        if ($tableName !== null) {
            $query .= ' AND table_name = :table_name';
            $parameters['table_name'] = $tableName;
        }

        $query .= ' ORDER BY table_name, seq_in_index';

        try {
            $statement = $pdo->prepare($query);
            $statement->execute($parameters);
            $indexes = $statement->fetchAll(PDO::FETCH_ASSOC);
        } catch (PDOException $metadataException) {
            error_log('[duplicate conflict field lookup] ' . $metadataException);
            return null;
        }

        $tables = array_unique(array_column($indexes, 'table_name'));
        if (count($tables) !== 1) {
            return null;
        }

        $columns = array_values(array_filter(
            array_column($indexes, 'column_name'),
            'is_string',
        ));
        if ($columns === []) {
            return null;
        }

        $fields = array_map(self::fieldLabel(...), $columns);
        if (count($fields) === 1) {
            return sprintf(
                'El campo «%s» ya existe o está siendo utilizado por otro registro.',
                $fields[0],
            );
        }

        $lastField = array_pop($fields);

        return sprintf(
            'La combinación de los campos «%s» y «%s» ya existe o está siendo utilizada por otro registro.',
            implode('», «', $fields),
            $lastField,
        );
    }

    private static function fieldLabel(string $column): string
    {
        if (isset(self::FIELD_LABELS[$column])) {
            return self::FIELD_LABELS[$column];
        }

        $label = preg_replace('/_id$/', '', $column) ?? $column;
        $label = str_replace('_', ' ', $label);

        return ucfirst($label);
    }
}
