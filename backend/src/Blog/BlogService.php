<?php

declare(strict_types=1);

namespace DesignLila\Blog;

use DesignLila\Database\Connection;
use DesignLila\Support\HttpException;
use DesignLila\Support\Input;
use PDOException;

final class BlogService
{
    /** @return list<string> */
    public static function listPublishedSlugs(): array
    {
        $slugs = Connection::get()->query(
            "SELECT slug FROM articulos_blog
             WHERE estado = 'publicado'
                OR (estado = 'programado' AND publicado_at <= CURRENT_TIMESTAMP)
             ORDER BY COALESCE(publicado_at, updated_at) DESC, id DESC"
        )->fetchAll(\PDO::FETCH_COLUMN);

        return array_map(static fn (mixed $slug): string => (string) $slug, $slugs);
    }

    public static function hasPublishedSlug(string $slug): bool
    {
        $statement = Connection::get()->prepare(
            "SELECT 1 FROM articulos_blog
             WHERE slug = :slug
               AND (estado = 'publicado'
                    OR (estado = 'programado' AND publicado_at <= CURRENT_TIMESTAMP))
             LIMIT 1"
        );
        $statement->execute(['slug' => $slug]);

        return $statement->fetchColumn() !== false;
    }

    /** @return array<string, mixed> */
    public static function listPosts(array $query, bool $admin = false): array
    {
        $page = self::queryInteger($query['page'] ?? null, 1, 100000);
        $perPage = self::queryInteger($query['per_page'] ?? null, 20, 100);
        $conditions = [];
        $parameters = [];

        if (!$admin) {
            $conditions[] = "(b.estado = 'publicado' OR (b.estado = 'programado' AND b.publicado_at <= CURRENT_TIMESTAMP))";
        } elseif (isset($query['status']) && $query['status'] !== '') {
            if (!in_array($query['status'], ['borrador', 'publicado', 'programado'], true)) {
                throw new HttpException('Invalid blog article status.', 422);
            }
            if ($query['status'] === 'publicado') {
                $conditions[] = "(b.estado = 'publicado' OR (b.estado = 'programado' AND b.publicado_at <= CURRENT_TIMESTAMP))";
            } elseif ($query['status'] === 'programado') {
                $conditions[] = "b.estado = 'programado' AND b.publicado_at > CURRENT_TIMESTAMP";
            } else {
                $conditions[] = "b.estado = 'borrador'";
            }
        }

        $search = trim($query['search'] ?? '');
        if ($search !== '') {
            $conditions[] = '(b.titulo LIKE :title OR b.resumen LIKE :summary OR b.categoria LIKE :category)';
            $pattern = '%' . mb_substr($search, 0, 100) . '%';
            $parameters += ['title' => $pattern, 'summary' => $pattern, 'category' => $pattern];
        }

        $where = $conditions === [] ? '' : ' WHERE ' . implode(' AND ', $conditions);
        $pdo = Connection::get();
        $count = $pdo->prepare("SELECT COUNT(*) FROM articulos_blog b{$where}");
        $count->execute($parameters);
        $total = (int) $count->fetchColumn();
        $statement = $pdo->prepare(
            "SELECT b.id, b.titulo AS title, b.slug, b.resumen AS excerpt, b.categoria AS category,
                    b.etiquetas AS tags, b.imagen_portada AS cover_image,
                    b.imagen_portada_alt AS cover_image_alt,
                    CASE WHEN b.estado = 'programado' AND b.publicado_at <= CURRENT_TIMESTAMP
                         THEN 'publicado' ELSE b.estado END AS status,
                    b.publicado_at AS published_at, b.created_at, b.updated_at,
                    u.nombre AS author
             FROM articulos_blog b JOIN usuarios u ON u.id = b.autor_id{$where}
             ORDER BY COALESCE(b.publicado_at, b.updated_at) DESC, b.id DESC
             LIMIT {$perPage} OFFSET " . (($page - 1) * $perPage)
        );
        $statement->execute($parameters);
        $items = array_map(self::decodeTags(...), $statement->fetchAll());

        return [
            'items' => $items,
            'pagination' => ['page' => $page, 'per_page' => $perPage, 'total' => $total],
        ];
    }

    /** @return array<string, mixed> */
    public static function getPostBySlug(string $slug): array
    {
        $statement = Connection::get()->prepare(
            "SELECT b.id, b.titulo AS title, b.slug, b.resumen AS excerpt,
                    b.contenido AS content, b.categoria AS category, b.etiquetas AS tags,
                    b.imagen_portada AS cover_image, b.imagen_portada_alt AS cover_image_alt,
                    b.meta_title, b.meta_description, b.publicado_at AS published_at,
                    b.created_at, b.updated_at, u.nombre AS author
             FROM articulos_blog b JOIN usuarios u ON u.id = b.autor_id
             WHERE b.slug = :slug
               AND (b.estado = 'publicado' OR (b.estado = 'programado' AND b.publicado_at <= CURRENT_TIMESTAMP))
             LIMIT 1"
        );
        $statement->execute(['slug' => $slug]);
        $post = $statement->fetch();
        if (!is_array($post)) {
            throw new HttpException('Blog article not found.', 404);
        }

        return self::decodeTags($post);
    }

    /** @return array<string, mixed> */
    public static function getAdminPost(int $id): array
    {
        $statement = Connection::get()->prepare(
            "SELECT b.id, b.titulo AS title, b.slug, b.resumen AS excerpt,
                    b.contenido AS content, b.categoria AS category, b.etiquetas AS tags,
                    b.imagen_portada AS cover_image, b.imagen_portada_alt AS cover_image_alt,
                    b.meta_title, b.meta_description,
                    CASE WHEN b.estado = 'programado' AND b.publicado_at <= CURRENT_TIMESTAMP
                         THEN 'publicado' ELSE b.estado END AS status,
                    b.publicado_at AS published_at, b.created_at, b.updated_at,
                    u.nombre AS author
             FROM articulos_blog b JOIN usuarios u ON u.id = b.autor_id
             WHERE b.id = :id"
        );
        $statement->execute(['id' => $id]);
        $post = $statement->fetch();
        if (!is_array($post)) {
            throw new HttpException('Blog article not found.', 404);
        }

        return self::decodeTags($post);
    }

    /** @return array<string, mixed> */
    public static function savePost(array $input, int $authorId, ?int $id = null): array
    {
        $pdo = Connection::get();
        $existing = null;
        if ($id !== null) {
            $query = $pdo->prepare('SELECT * FROM articulos_blog WHERE id = :id');
            $query->execute(['id' => $id]);
            $existing = $query->fetch();
            if (!is_array($existing)) {
                throw new HttpException('Blog article not found.', 404);
            }
        }

        $title = Input::string($input, 'title', 200);
        $slug = self::slug(Input::string($input, 'slug', 220));
        $excerpt = Input::string($input, 'excerpt', 500, false);
        $content = Input::string($input, 'content', 1000000, false, false) ?? '';
        $category = Input::string($input, 'category', 120, false);
        $coverImage = self::imagePath(Input::string($input, 'cover_image', 500, false));
        $coverImageAlt = Input::string($input, 'cover_image_alt', 255, false);
        $metaTitle = Input::string($input, 'meta_title', 255, false);
        $metaDescription = Input::string($input, 'meta_description', 320, false);
        $tags = self::tags($input['tags'] ?? []);
        $status = $input['status'] ?? 'borrador';

        if (!is_string($status) || !in_array($status, ['borrador', 'publicado', 'programado'], true)) {
            throw new HttpException('Invalid blog article status.', 422);
        }
        if ($status !== 'borrador' && trim($content) === '') {
            throw new HttpException('Published articles must include content.', 422);
        }

        $publishedAt = null;
        if ($status === 'programado') {
            $publishedAt = self::scheduledDate($input['published_at'] ?? null);
            if (new \DateTimeImmutable($publishedAt) <= new \DateTimeImmutable()) {
                throw new HttpException('The scheduled publication date must be in the future.', 422);
            }
        } elseif ($status === 'publicado') {
            $publishedAt = $existing !== null && $existing['estado'] === 'publicado'
                ? $existing['publicado_at']
                : date('Y-m-d H:i:s');
        }

        try {
            if ($id === null) {
                $statement = $pdo->prepare(
                    'INSERT INTO articulos_blog
                     (autor_id, titulo, slug, resumen, contenido, categoria, etiquetas,
                      imagen_portada, imagen_portada_alt, meta_title, meta_description, estado, publicado_at)
                     VALUES (:author_id, :title, :slug, :excerpt, :content, :category, :tags,
                      :cover_image, :cover_image_alt, :meta_title, :meta_description, :status, :published_at)'
                );
                $statement->execute([
                    'author_id' => $authorId,
                    'title' => $title,
                    'slug' => $slug,
                    'excerpt' => $excerpt,
                    'content' => $content,
                    'category' => $category,
                    'tags' => json_encode($tags, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
                    'cover_image' => $coverImage,
                    'cover_image_alt' => $coverImageAlt,
                    'meta_title' => $metaTitle,
                    'meta_description' => $metaDescription,
                    'status' => $status,
                    'published_at' => $publishedAt,
                ]);
                $id = (int) $pdo->lastInsertId();
            } else {
                $statement = $pdo->prepare(
                    'UPDATE articulos_blog
                     SET titulo = :title, slug = :slug, resumen = :excerpt, contenido = :content,
                         categoria = :category, etiquetas = :tags, imagen_portada = :cover_image,
                         imagen_portada_alt = :cover_image_alt, meta_title = :meta_title,
                         meta_description = :meta_description, estado = :status, publicado_at = :published_at
                     WHERE id = :id'
                );
                $statement->execute([
                    'title' => $title,
                    'slug' => $slug,
                    'excerpt' => $excerpt,
                    'content' => $content,
                    'category' => $category,
                    'tags' => json_encode($tags, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
                    'cover_image' => $coverImage,
                    'cover_image_alt' => $coverImageAlt,
                    'meta_title' => $metaTitle,
                    'meta_description' => $metaDescription,
                    'status' => $status,
                    'published_at' => $publishedAt,
                    'id' => $id,
                ]);
            }
        } catch (PDOException $exception) {
            if ((string) $exception->getCode() === '23000') {
                throw new HttpException('That blog URL is already in use.', 409, [], $exception);
            }
            throw $exception;
        }

        return self::getAdminPost($id);
    }

    public static function deletePost(int $id): void
    {
        $statement = Connection::get()->prepare('DELETE FROM articulos_blog WHERE id = :id');
        $statement->execute(['id' => $id]);
        if ($statement->rowCount() === 0) {
            $exists = Connection::get()->prepare('SELECT 1 FROM articulos_blog WHERE id = :id');
            $exists->execute(['id' => $id]);
            if ($exists->fetchColumn() === false) {
                throw new HttpException('Blog article not found.', 404);
            }
        }
    }

    private static function slug(string $value): string
    {
        $value = mb_strtolower(trim($value));
        if (!preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/D', $value)) {
            throw new HttpException('The article URL must use lowercase letters, numbers, and hyphens.', 422);
        }

        return $value;
    }

    private static function imagePath(?string $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }
        if (str_starts_with($value, '/') && !str_starts_with($value, '//')
            && !preg_match('#(?:^|/)\.\.(?:/|$)#', $value)) {
            return $value;
        }
        $url = filter_var($value, FILTER_VALIDATE_URL);
        if ($url === false || strtolower((string) parse_url($value, PHP_URL_SCHEME)) !== 'https'
            || parse_url($value, PHP_URL_HOST) !== 'res.cloudinary.com'
            || parse_url($value, PHP_URL_USER) !== null || parse_url($value, PHP_URL_PASS) !== null) {
            throw new HttpException('Cover image must be an HTTPS URL or a site-relative path.', 422);
        }

        return $value;
    }

    /** @return list<string> */
    private static function tags(mixed $value): array
    {
        if (!is_array($value) || !array_is_list($value) || count($value) > 20) {
            throw new HttpException('Article tags must be a list of up to 20 labels.', 422);
        }
        $tags = [];
        foreach ($value as $tag) {
            if (!is_string($tag) || trim($tag) === '' || mb_strlen(trim($tag)) > 50) {
                throw new HttpException('Each article tag must contain 1 to 50 characters.', 422);
            }
            $normalized = trim($tag);
            if (!in_array($normalized, $tags, true)) {
                $tags[] = $normalized;
            }
        }

        return $tags;
    }

    private static function scheduledDate(mixed $value): string
    {
        if (!is_string($value)) {
            throw new HttpException('A scheduled publication date is required.', 422);
        }
        $date = \DateTimeImmutable::createFromFormat('!Y-m-d\TH:i', $value);
        $errors = \DateTimeImmutable::getLastErrors();
        if ($date === false || ($errors !== false && ($errors['warning_count'] || $errors['error_count']))
            || $date->format('Y-m-d\TH:i') !== $value) {
            throw new HttpException('The scheduled publication date is invalid.', 422);
        }

        return $date->format('Y-m-d H:i:s');
    }

    /** @param array<string, mixed> $row
     *  @return array<string, mixed>
     */
    private static function decodeTags(array $row): array
    {
        $decoded = json_decode((string) ($row['tags'] ?? '[]'), true, 512, JSON_THROW_ON_ERROR);
        if (!is_array($decoded) || !array_is_list($decoded)
            || array_filter($decoded, static fn ($tag): bool => !is_string($tag)) !== []) {
            throw new \RuntimeException('Stored blog tags are invalid.');
        }
        $row['tags'] = $decoded;

        return $row;
    }

    private static function queryInteger(mixed $value, int $default, int $max): int
    {
        $parsed = filter_var($value ?? $default, FILTER_VALIDATE_INT);
        if ($parsed === false || $parsed < 1 || $parsed > $max) {
            throw new HttpException('Invalid pagination values.', 422);
        }

        return (int) $parsed;
    }
}
