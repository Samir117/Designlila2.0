-- Read-only preflight for the blog and digital-commerce migrations.
-- Safe to run before a backup; this file does not create or alter any data.
-- Review all result sets and compare them with the migration requirements.

SELECT SCHEMA_NAME AS target_database
FROM information_schema.SCHEMATA
WHERE SCHEMA_NAME = 'designli_database';

SELECT TABLE_NAME, ENGINE
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'designli_database'
  AND TABLE_NAME IN (
      'usuarios', 'permisos', 'roles', 'rol_permisos',
      'productos', 'producto_variantes', 'pedidos', 'detalle_pedido', 'pagos', 'envios'
  )
ORDER BY TABLE_NAME;

SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'designli_database'
  AND (
      (TABLE_NAME = 'usuarios' AND COLUMN_NAME IN ('id'))
      OR (TABLE_NAME = 'permisos' AND COLUMN_NAME IN ('id', 'codigo', 'nombre', 'descripcion'))
      OR (TABLE_NAME = 'roles' AND COLUMN_NAME IN ('id', 'nombre'))
      OR (TABLE_NAME = 'rol_permisos' AND COLUMN_NAME IN ('rol_id', 'permiso_id'))
      OR (TABLE_NAME = 'productos' AND COLUMN_NAME IN ('id', 'modo_inventario', 'controlar_stock'))
      OR (TABLE_NAME = 'producto_variantes' AND COLUMN_NAME IN ('id', 'producto_id'))
      OR (TABLE_NAME = 'pedidos' AND COLUMN_NAME IN (
          'id', 'estado', 'direccion_envio', 'ciudad_envio',
          'departamento_envio', 'pais_envio'
      ))
      OR (TABLE_NAME = 'detalle_pedido' AND COLUMN_NAME IN ('id', 'pedido_id', 'producto_id', 'atributos_variante'))
      OR (TABLE_NAME = 'pagos' AND COLUMN_NAME IN ('id', 'pedido_id', 'estado'))
      OR (TABLE_NAME = 'envios' AND COLUMN_NAME IN ('id', 'pedido_id'))
  )
ORDER BY TABLE_NAME, COLUMN_NAME;

SELECT TABLE_NAME, CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'designli_database'
  AND TABLE_NAME IN (
      'rol_permisos', 'producto_variantes', 'pedidos', 'detalle_pedido', 'pagos', 'envios'
  )
  AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME, CONSTRAINT_NAME, ORDINAL_POSITION;
