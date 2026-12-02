-- Digital-commerce schema for MariaDB 10.11.
-- Run against a backed-up TEST database only after reviewing all preflight results.
-- All schema and table references target designli_database explicitly.
-- Stop unless every referenced parent table is InnoDB and each referenced id is
-- BIGINT UNSIGNED. Adjust foreign-key column types if the live schema differs.
--
-- Decisions encoded by this migration:
-- - Delivery type is independent of simple/variant inventory mode.
-- - Product-level files may be shared; variants may also have variant-specific files.
-- - Existing products and order lines remain physical by default.
-- - Mixed carts require shipping if at least one purchased line is physical.
-- - Each purchased order line receives one entitlement per digital file.
-- - File defaults are five downloads within 30 days; backend snapshots these limits.
-- - File bytes live outside the public web root; ruta_privada is never a public URL.

SELECT TABLE_NAME, ENGINE
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'designli_database'
  AND TABLE_NAME IN (
      'productos', 'producto_variantes', 'pedidos', 'detalle_pedido', 'pagos'
  )
ORDER BY TABLE_NAME;

SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'designli_database'
  AND (
      (TABLE_NAME = 'productos' AND COLUMN_NAME IN ('id', 'modo_inventario', 'controlar_stock'))
      OR (TABLE_NAME = 'producto_variantes' AND COLUMN_NAME IN ('id', 'producto_id'))
      OR (TABLE_NAME = 'pedidos' AND COLUMN_NAME IN (
          'id', 'direccion_envio', 'ciudad_envio', 'departamento_envio', 'pais_envio'
      ))
      OR (TABLE_NAME = 'detalle_pedido' AND COLUMN_NAME IN ('id', 'pedido_id', 'producto_id', 'atributos_variante'))
      OR (TABLE_NAME = 'pagos' AND COLUMN_NAME IN ('id', 'pedido_id', 'estado'))
  )
ORDER BY TABLE_NAME, COLUMN_NAME;

ALTER TABLE `designli_database`.`productos`
    ADD COLUMN tipo_entrega ENUM('fisico', 'digital') NOT NULL DEFAULT 'fisico'
        AFTER modo_inventario,
    ADD CONSTRAINT chk_productos_digital_sin_stock
        CHECK (tipo_entrega = 'fisico' OR controlar_stock = 0);

ALTER TABLE `designli_database`.`pedidos`
    ADD COLUMN requiere_envio TINYINT(1) NOT NULL DEFAULT 1 AFTER estado,
    MODIFY COLUMN direccion_envio VARCHAR(255) NULL,
    MODIFY COLUMN ciudad_envio VARCHAR(100) NULL,
    MODIFY COLUMN departamento_envio VARCHAR(100) NULL,
    MODIFY COLUMN pais_envio VARCHAR(100) NULL DEFAULT NULL,
    ADD CONSTRAINT chk_pedidos_envio_direccion
        CHECK (
            requiere_envio = 0
            OR (
                direccion_envio IS NOT NULL
                AND ciudad_envio IS NOT NULL
                AND departamento_envio IS NOT NULL
                AND pais_envio IS NOT NULL
            )
        );

ALTER TABLE `designli_database`.`detalle_pedido`
    ADD COLUMN tipo_entrega ENUM('fisico', 'digital') NOT NULL DEFAULT 'fisico'
        AFTER atributos_variante;

ALTER TABLE `designli_database`.`producto_variantes`
    ADD UNIQUE KEY uq_variante_producto_id (producto_id, id);

CREATE TABLE `designli_database`.`producto_archivos_digitales` (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    producto_id BIGINT UNSIGNED NOT NULL,
    variante_id BIGINT UNSIGNED NULL,
    nombre_original VARCHAR(255) NOT NULL,
    ruta_privada VARCHAR(500) NOT NULL,
    mime_type VARCHAR(127) NOT NULL,
    tamano_bytes BIGINT UNSIGNED NOT NULL,
    max_descargas SMALLINT UNSIGNED NOT NULL DEFAULT 5,
    vigencia_dias SMALLINT UNSIGNED NOT NULL DEFAULT 30,
    estado TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_producto_archivo_activo (producto_id, variante_id, estado),
    CONSTRAINT fk_producto_archivo_producto
        FOREIGN KEY (producto_id) REFERENCES `designli_database`.`productos` (id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_producto_archivo_variante
        FOREIGN KEY (producto_id, variante_id)
        REFERENCES `designli_database`.`producto_variantes` (producto_id, id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_producto_archivo_limites
        CHECK (max_descargas > 0 AND vigencia_dias > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `designli_database`.`pedido_descargas` (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    detalle_pedido_id BIGINT UNSIGNED NOT NULL,
    archivo_id BIGINT UNSIGNED NOT NULL,
    pago_id BIGINT UNSIGNED NOT NULL,
    token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    max_descargas SMALLINT UNSIGNED NOT NULL,
    descargas_realizadas SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    expira_at DATETIME NOT NULL,
    ultima_descarga_at DATETIME NULL,
    revocada_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_pedido_descarga_token (token_hash),
    UNIQUE KEY uq_pedido_linea_archivo (detalle_pedido_id, archivo_id),
    KEY idx_pedido_descarga_expiracion (expira_at, revocada_at),
    CONSTRAINT fk_pedido_descarga_detalle
        FOREIGN KEY (detalle_pedido_id) REFERENCES `designli_database`.`detalle_pedido` (id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_pedido_descarga_archivo
        FOREIGN KEY (archivo_id) REFERENCES `designli_database`.`producto_archivos_digitales` (id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_pedido_descarga_pago
        FOREIGN KEY (pago_id) REFERENCES `designli_database`.`pagos` (id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_pedido_descarga_contador
        CHECK (max_descargas > 0 AND descargas_realizadas <= max_descargas)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `designli_database`.`pedido_descargas_eventos` (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    pedido_descarga_id BIGINT UNSIGNED NULL,
    resultado ENUM(
        'descarga_exitosa',
        'token_invalido',
        'pago_no_aprobado',
        'acceso_revocado',
        'acceso_expirado',
        'limite_superado',
        'archivo_no_disponible'
    ) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_pedido_descargas_eventos_fecha (pedido_descarga_id, created_at),
    CONSTRAINT fk_pedido_descargas_evento_acceso
        FOREIGN KEY (pedido_descarga_id) REFERENCES `designli_database`.`pedido_descargas` (id)
        ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Postflight: confirm delivery columns, engines, and foreign-key relationships.
SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, COLUMN_DEFAULT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'designli_database'
  AND (
      (TABLE_NAME = 'productos' AND COLUMN_NAME = 'tipo_entrega')
      OR (TABLE_NAME = 'pedidos' AND COLUMN_NAME = 'requiere_envio')
      OR (TABLE_NAME = 'detalle_pedido' AND COLUMN_NAME = 'tipo_entrega')
  )
ORDER BY TABLE_NAME;

SELECT COLUMN_NAME, IS_NULLABLE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'designli_database'
  AND TABLE_NAME = 'pedidos'
  AND COLUMN_NAME IN (
      'direccion_envio', 'ciudad_envio', 'departamento_envio', 'pais_envio'
  )
ORDER BY COLUMN_NAME;

SELECT TABLE_NAME, ENGINE
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'designli_database'
  AND TABLE_NAME IN (
      'producto_archivos_digitales', 'pedido_descargas', 'pedido_descargas_eventos'
  )
ORDER BY TABLE_NAME;

SELECT TABLE_NAME, CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'designli_database'
  AND TABLE_NAME IN (
      'producto_archivos_digitales', 'pedido_descargas', 'pedido_descargas_eventos'
  )
  AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME, CONSTRAINT_NAME;
