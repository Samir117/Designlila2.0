-- Product-level quantity discounts for MariaDB 10.11.
-- Run against a backed-up TEST database only after reviewing the preflight results.
-- The existing products.id column must be BIGINT UNSIGNED and InnoDB.

SELECT TABLE_NAME, ENGINE
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'designli_database'
  AND TABLE_NAME = 'productos';

SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'designli_database'
  AND TABLE_NAME = 'productos'
  AND COLUMN_NAME = 'id';

CREATE TABLE `designli_database`.`producto_descuentos_cantidad` (
    producto_id BIGINT UNSIGNED NOT NULL,
    porcentaje DECIMAL(5,2) UNSIGNED NOT NULL,
    cantidad_minima SMALLINT UNSIGNED NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (producto_id),
    CONSTRAINT fk_descuento_cantidad_producto
        FOREIGN KEY (producto_id) REFERENCES `designli_database`.`productos` (id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT chk_descuento_cantidad_porcentaje
        CHECK (porcentaje > 0 AND porcentaje < 100),
    CONSTRAINT chk_descuento_cantidad_minima
        CHECK (cantidad_minima >= 2)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'designli_database'
  AND TABLE_NAME = 'producto_descuentos_cantidad'
ORDER BY ORDINAL_POSITION;
