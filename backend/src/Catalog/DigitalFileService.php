<?php

declare(strict_types=1);

namespace DesignLila\Catalog;

use DesignLila\Database\Connection;
use DesignLila\Support\HttpException;
use DesignLila\Support\Input;
use PDO;
use ZipArchive;

final class DigitalFileService
{
    private const MAX_FILE_BYTES = 25 * 1024 * 1024;
    private const MAX_ZIP_ENTRIES = 5000;
    private const MAX_ZIP_UNCOMPRESSED_BYTES = 200 * 1024 * 1024;

    /** @return list<array<string, mixed>> */
    public static function listForProduct(int $productId): array
    {
        self::requireProduct(Connection::get(), $productId);
        $statement = Connection::get()->prepare(
            'SELECT id, variante_id, nombre_original, mime_type, tamano_bytes,
                    max_descargas, vigencia_dias, estado, created_at
             FROM producto_archivos_digitales WHERE producto_id = :id ORDER BY id'
        );
        $statement->execute(['id' => $productId]);

        return $statement->fetchAll();
    }

    /** @param array<string, mixed>|null $file
     *  @return array<string, mixed>
     */
    public static function upload(int $productId, array $input, ?array $file): array
    {
        $pdo = Connection::get();
        $product = self::requireProduct($pdo, $productId);
        if ($product['tipo_entrega'] !== 'digital') {
            throw new HttpException('Digital files can only be uploaded to digital products.', 409);
        }
        $variantId = isset($input['variant_id']) && $input['variant_id'] !== ''
            ? Input::id($input, 'variant_id')
            : null;
        if ($variantId !== null) {
            if ($product['modo_inventario'] !== 'variantes') {
                throw new HttpException('Only variant products can have variant-specific files.', 422);
            }
            $variant = $pdo->prepare(
                'SELECT id FROM producto_variantes
                 WHERE id = :variant_id AND producto_id = :product_id AND estado = 1'
            );
            $variant->execute(['variant_id' => $variantId, 'product_id' => $productId]);
            if ($variant->fetchColumn() === false) {
                throw new HttpException('Selected variant is not available.', 422);
            }
        }

        $maxDownloads = 5;
        $validityDays = 30;
        [$temporaryPath, $originalName, $mimeType, $size, $extension] = self::validateUpload($file);

        $directory = dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'storage'
            . DIRECTORY_SEPARATOR . 'digital-products' . DIRECTORY_SEPARATOR . $productId;
        if (!is_dir($directory) && !mkdir($directory, 0700, true) && !is_dir($directory)) {
            throw new \RuntimeException('Unable to create private digital product storage.');
        }

        $filename = bin2hex(random_bytes(24)) . '.' . $extension;
        $absolutePath = $directory . DIRECTORY_SEPARATOR . $filename;
        $relativePath = "storage/digital-products/{$productId}/{$filename}";
        if (!move_uploaded_file($temporaryPath, $absolutePath)) {
            throw new \RuntimeException('Unable to save the uploaded digital product file.');
        }
        chmod($absolutePath, 0600);

        try {
            $statement = $pdo->prepare(
                'INSERT INTO producto_archivos_digitales
                 (producto_id, variante_id, nombre_original, ruta_privada, mime_type, tamano_bytes,
                  max_descargas, vigencia_dias, estado)
                 VALUES (:product_id, :variant_id, :name, :path, :mime, :size, :max_downloads, :validity_days, 1)'
            );
            $statement->execute([
                'product_id' => $productId,
                'variant_id' => $variantId,
                'name' => $originalName,
                'path' => $relativePath,
                'mime' => $mimeType,
                'size' => $size,
                'max_downloads' => $maxDownloads,
                'validity_days' => $validityDays,
            ]);
            $id = (int) $pdo->lastInsertId();
        } catch (\Throwable $exception) {
            unlink($absolutePath);
            throw $exception;
        }

        return [
            'id' => $id,
            'product_id' => $productId,
            'variant_id' => $variantId,
            'name' => $originalName,
            'mime_type' => $mimeType,
            'size_bytes' => $size,
            'max_downloads' => $maxDownloads,
            'validity_days' => $validityDays,
            'active' => true,
        ];
    }

    public static function setActive(int $productId, int $fileId, bool $active): void
    {
        self::requireProduct(Connection::get(), $productId);
        $statement = Connection::get()->prepare(
            'UPDATE producto_archivos_digitales SET estado = :active
             WHERE id = :file_id AND producto_id = :product_id'
        );
        $statement->execute([
            'active' => (int) $active,
            'file_id' => $fileId,
            'product_id' => $productId,
        ]);
        if ($statement->rowCount() === 0) {
            $exists = Connection::get()->prepare(
                'SELECT 1 FROM producto_archivos_digitales WHERE id = :file_id AND producto_id = :product_id'
            );
            $exists->execute(['file_id' => $fileId, 'product_id' => $productId]);
            if ($exists->fetchColumn() === false) {
                throw new HttpException('Digital file not found for this product.', 404);
            }
        }
    }

    /** @return array<string, mixed> */
    private static function requireProduct(PDO $pdo, int $productId): array
    {
        $query = $pdo->prepare('SELECT id, modo_inventario, tipo_entrega FROM productos WHERE id = :id');
        $query->execute(['id' => $productId]);
        $product = $query->fetch();
        if (!is_array($product)) {
            throw new HttpException('Product not found.', 404);
        }
        return $product;
    }

    /** @param array<string, mixed>|null $file
     *  @return array{string,string,string,int,string}
     */
    private static function validateUpload(?array $file): array
    {
        if ($file === null || !isset($file['error']) || (int) $file['error'] !== UPLOAD_ERR_OK) {
            if ($file !== null && (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_INI_SIZE) {
                throw new HttpException('Digital files must not exceed 25 MiB.', 413);
            }
            throw new HttpException('A valid digital product file is required.', 422);
        }
        $temporaryPath = $file['tmp_name'] ?? null;
        if (!is_string($temporaryPath) || !is_uploaded_file($temporaryPath)) {
            throw new HttpException('Invalid uploaded digital product file.', 422);
        }
        $size = filesize($temporaryPath);
        if (!is_int($size) || $size < 1 || $size > self::MAX_FILE_BYTES) {
            throw new HttpException('Digital files must be between 1 byte and 25 MiB.', 413);
        }

        $originalName = $file['name'] ?? null;
        if (!is_string($originalName)) {
            throw new HttpException('Uploaded file name is invalid.', 422);
        }
        $originalName = basename(str_replace('\\', '/', $originalName));
        $originalName = preg_replace('/[\x00-\x1F\x7F]/u', '', $originalName) ?? '';
        if ($originalName === '' || mb_strlen($originalName) > 255) {
            throw new HttpException('Uploaded file name is empty or too long.', 422);
        }

        $extension = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));
        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mimeType = $finfo->file($temporaryPath);
        $allowed = [
            'pdf' => ['application/pdf'],
            'zip' => ['application/zip', 'application/x-zip-compressed'],
        ];
        if (!isset($allowed[$extension]) || !is_string($mimeType) || !in_array($mimeType, $allowed[$extension], true)) {
            throw new HttpException('Digital files must be valid PDF or ZIP files.', 422);
        }
        if ($extension === 'zip') {
            self::validateZipContents($temporaryPath);
        }

        return [$temporaryPath, $originalName, $mimeType, $size, $extension];
    }

    private static function validateZipContents(string $path): void
    {
        if (!class_exists(ZipArchive::class)) {
            throw new HttpException('ZIP upload validation is unavailable because PHP ext-zip is not enabled.', 503);
        }
        $archive = new ZipArchive();
        if ($archive->open($path) !== true) {
            throw new HttpException('The uploaded ZIP file is invalid.', 422);
        }
        try {
            if ($archive->numFiles < 1 || $archive->numFiles > self::MAX_ZIP_ENTRIES) {
                throw new HttpException('ZIP files must contain between 1 and 5000 entries.', 422);
            }
            $uncompressedBytes = 0;
            $blockedExtensions = [
                'apk', 'app', 'bat', 'bash', 'cmd', 'com', 'cgi', 'cjs', 'dll', 'dmg', 'exe',
                'gz', 'html', 'htm', 'jar', 'js', 'mjs', 'msi', 'php', 'phar', 'phtml',
                'pl', 'py', 'rb', 'rar', 'scr', 'sh', 'so', 'svg', 'tar', 'vbs', 'zip',
            ];
            for ($index = 0; $index < $archive->numFiles; $index++) {
                $entry = $archive->statIndex($index);
                $name = $archive->getNameIndex($index);
                if (!is_array($entry) || !is_string($name)) {
                    throw new HttpException('The uploaded ZIP file could not be inspected.', 422);
                }
                $extension = strtolower(pathinfo($name, PATHINFO_EXTENSION));
                if (in_array($extension, $blockedExtensions, true)) {
                    throw new HttpException('ZIP files cannot contain executable, script, or nested archive files.', 422);
                }
                $entrySize = (int) ($entry['size'] ?? 0);
                $compressedSize = (int) ($entry['comp_size'] ?? 0);
                $uncompressedBytes += $entrySize;
                if (
                    $uncompressedBytes > self::MAX_ZIP_UNCOMPRESSED_BYTES
                    || ($entrySize > 0 && $compressedSize > 0 && $entrySize / $compressedSize > 100)
                ) {
                    throw new HttpException('ZIP contents exceed the allowed expansion limits.', 422);
                }
            }
        } finally {
            $archive->close();
        }
    }
}
