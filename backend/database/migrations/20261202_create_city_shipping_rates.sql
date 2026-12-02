-- City and department based shipping rates.
-- Digital-only orders never use these rates; mixed orders use one rate for the
-- physical shipment and persist it in pedidos.costo_envio.

-- Preflight: confirm the hosting database is named designli_database.
-- If the table already exists, inspect its definition before continuing.
SELECT DATABASE() AS selected_database;
SELECT TABLE_SCHEMA, TABLE_NAME
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'designli_database'
  AND TABLE_NAME = 'tarifas_envio_ciudad';

CREATE TABLE IF NOT EXISTS `designli_database`.`tarifas_envio_ciudad` (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    ciudad VARCHAR(100) NOT NULL,
    departamento VARCHAR(100) NOT NULL,
    costo DECIMAL(12,2) UNSIGNED NOT NULL,
    estado TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_tarifas_envio_destino (ciudad, departamento),
    KEY idx_tarifas_envio_estado_destino (estado, departamento, ciudad),
    CONSTRAINT chk_tarifas_envio_estado CHECK (estado IN (0, 1)),
    CONSTRAINT chk_tarifas_envio_costo CHECK (costo >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Postflight: confirm the table, unique destination key, and initial empty state.
SHOW CREATE TABLE `designli_database`.`tarifas_envio_ciudad`;
SELECT COUNT(*) AS configured_rates
FROM `designli_database`.`tarifas_envio_ciudad`;
