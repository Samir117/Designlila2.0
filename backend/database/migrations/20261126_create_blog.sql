-- Preflight: run these checks first. Stop if usuarios.id is not BIGINT UNSIGNED
-- on InnoDB, or if any required permission/role column is missing.
-- All schema and table references target designli_database explicitly.
SELECT c.COLUMN_TYPE, t.ENGINE
FROM information_schema.COLUMNS c
JOIN information_schema.TABLES t
  ON t.TABLE_SCHEMA = c.TABLE_SCHEMA AND t.TABLE_NAME = c.TABLE_NAME
WHERE c.TABLE_SCHEMA = 'designli_database'
  AND c.TABLE_NAME = 'usuarios'
  AND c.COLUMN_NAME = 'id';

SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = 'designli_database'
  AND (
      (TABLE_NAME = 'permisos' AND COLUMN_NAME IN ('codigo', 'nombre', 'descripcion', 'id'))
      OR (TABLE_NAME = 'roles' AND COLUMN_NAME IN ('id', 'nombre'))
      OR (TABLE_NAME = 'rol_permisos' AND COLUMN_NAME IN ('rol_id', 'permiso_id'))
  )
ORDER BY TABLE_NAME, COLUMN_NAME;

CREATE TABLE IF NOT EXISTS `designli_database`.`articulos_blog` (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    autor_id BIGINT UNSIGNED NOT NULL,
    titulo VARCHAR(200) NOT NULL,
    slug VARCHAR(220) NOT NULL,
    resumen VARCHAR(500) NULL,
    contenido LONGTEXT NOT NULL,
    categoria VARCHAR(120) NULL,
    etiquetas JSON NOT NULL,
    imagen_portada VARCHAR(500) NULL,
    imagen_portada_alt VARCHAR(255) NULL,
    meta_title VARCHAR(255) NULL,
    meta_description VARCHAR(320) NULL,
    estado ENUM('borrador', 'publicado', 'programado') NOT NULL DEFAULT 'borrador',
    publicado_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_articulos_blog_slug (slug),
    KEY idx_articulos_blog_estado_publicado (estado, publicado_at),
    KEY idx_articulos_blog_categoria (categoria),
    CONSTRAINT fk_articulos_blog_autor
        FOREIGN KEY (autor_id) REFERENCES `designli_database`.`usuarios` (id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `designli_database`.`permisos` (codigo, nombre, descripcion)
VALUES ('blog.gestionar', 'Gestionar blog', 'Crear, editar y publicar artículos del blog')
ON DUPLICATE KEY UPDATE
    nombre = VALUES(nombre),
    descripcion = VALUES(descripcion);

INSERT IGNORE INTO `designli_database`.`rol_permisos` (rol_id, permiso_id)
SELECT r.id, p.id
FROM `designli_database`.`roles` r
JOIN `designli_database`.`permisos` p ON p.codigo = 'blog.gestionar'
WHERE r.nombre IN ('Superadministrador', 'Administrador');

-- Postflight: confirm the table, author foreign key, permission, and grants.
SELECT TABLE_NAME, ENGINE
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'designli_database' AND TABLE_NAME = 'articulos_blog';

SELECT CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'designli_database'
  AND TABLE_NAME = 'articulos_blog'
  AND REFERENCED_TABLE_NAME IS NOT NULL;

SELECT r.nombre AS rol, p.codigo AS permiso
FROM `designli_database`.`roles` r
JOIN `designli_database`.`rol_permisos` rp ON rp.rol_id = r.id
JOIN `designli_database`.`permisos` p ON p.id = rp.permiso_id
WHERE p.codigo = 'blog.gestionar'
ORDER BY r.nombre;
