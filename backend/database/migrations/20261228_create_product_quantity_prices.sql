-- Tiered unit prices for MariaDB 10.11.
-- Run against a backed-up TEST database only after reviewing the preflight results.
-- The existing productos.id column must be BIGINT UNSIGNED and InnoDB.

SELECT TABLE_NAME, ENGINE
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'designli_database'
  AND TABLE_NAME = 'productos';

SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'designli_database'
  AND TABLE_NAME = 'productos'
  AND COLUMN_NAME = 'id';

CREATE TABLE `designli_database`.`producto_precios_cantidad` (
    producto_id BIGINT UNSIGNED NOT NULL,
    cantidad_desde SMALLINT UNSIGNED NOT NULL,
    cantidad_hasta SMALLINT UNSIGNED NULL,
    precio_unitario DECIMAL(12,2) UNSIGNED NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (producto_id, cantidad_desde),
    CONSTRAINT fk_precio_cantidad_producto
        FOREIGN KEY (producto_id) REFERENCES `designli_database`.`productos` (id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT chk_precio_cantidad_rango
        CHECK (
            cantidad_desde BETWEEN 1 AND 999
            AND (cantidad_hasta IS NULL OR cantidad_hasta BETWEEN cantidad_desde AND 999)
        )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'designli_database'
  AND TABLE_NAME = 'producto_precios_cantidad'
ORDER BY ORDINAL_POSITION;
