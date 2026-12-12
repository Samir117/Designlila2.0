-- Persist the review timestamp used by approval-date payment reports.
-- Run against a backed-up TEST database only after reviewing all preflight results.
-- Stop unless the selected database is designli_database and pagos contains fecha_pago,
-- estado, and updated_at; also confirm the index name is not already in use.

SELECT DATABASE() AS selected_database;
SELECT TABLE_SCHEMA, TABLE_NAME, ENGINE
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'designli_database'
  AND TABLE_NAME = 'pagos';

SELECT TABLE_SCHEMA, TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'designli_database'
  AND TABLE_NAME = 'pagos'
  AND COLUMN_NAME IN ('estado', 'updated_at', 'fecha_aprobacion');

SELECT COUNT(*) AS approved_payments_to_backfill
FROM `designli_database`.`pagos`
WHERE estado = 'aprobado';

ALTER TABLE `designli_database`.`pagos`
    ADD COLUMN fecha_aprobacion DATETIME NULL AFTER fecha_pago,
    ADD KEY idx_pagos_estado_fecha_aprobacion (estado, fecha_aprobacion);

UPDATE `designli_database`.`pagos`
SET fecha_aprobacion = updated_at
WHERE estado = 'aprobado'
  AND fecha_aprobacion IS NULL;

SHOW CREATE TABLE `designli_database`.`pagos`;
SELECT COUNT(*) AS approved_payments_without_approval_date
FROM `designli_database`.`pagos`
WHERE estado = 'aprobado'
  AND fecha_aprobacion IS NULL;
