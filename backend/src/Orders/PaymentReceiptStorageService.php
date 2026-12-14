<?php

declare(strict_types=1);

namespace DesignLila\Orders;

use DesignLila\Config\Env;
use DesignLila\Media\CloudinaryClientFactory;
use DesignLila\Support\HttpException;
use GuzzleHttp\Client;

final class PaymentReceiptStorageService
{
    private const MAX_FILE_BYTES = 5 * 1024 * 1024;
    private const CLOUDINARY_REFERENCE_PREFIX = 'cloudinary:raw:';

    /** @param array<string, mixed>|null $file */
    public static function store(?array $file): string
    {
        $validated = self::validate($file);
        $folder = self::paymentProofFolder();
        $publicId = $folder . '/' . bin2hex(random_bytes(24)) . '.' . $validated['extension'];

        try {
            $result = CloudinaryClientFactory::create()->uploadApi()->upload(
                $validated['temporary_path'],
                [
                    // PHP's temporary upload path ends in .tmp; pass the validated real filename to Cloudinary.
                    'filename' => basename($publicId),
                    'public_id' => $publicId,
                    'overwrite' => false,
                    'resource_type' => 'raw',
                    'type' => 'authenticated',
                    'unique_filename' => false,
                    'use_filename' => false,
                ],
            );
            $storedPublicId = $result['public_id'] ?? null;
            if (
                !is_string($storedPublicId)
                || !self::isExpectedCloudinaryPublicId($storedPublicId, $publicId)
            ) {
                error_log('[Cloudinary payment receipt upload] Unexpected public_id response: ' . json_encode([
                    'requested' => $publicId,
                    'returned' => is_string($storedPublicId) ? $storedPublicId : get_debug_type($storedPublicId),
                ]));
                if (is_string($storedPublicId) && $storedPublicId !== '') {
                    self::deleteCloudinaryAsset($storedPublicId);
                }
                throw new HttpException('Cloudinary no devolvió una referencia válida para el comprobante.', 502);
            }
        } catch (\Throwable $exception) {
            error_log('[Cloudinary payment receipt upload] ' . $exception->getMessage());
            if ($exception instanceof HttpException) {
                throw $exception;
            }
            throw new HttpException('No se pudo guardar el comprobante en Cloudinary. Inténtalo de nuevo.', 502);
        }

        return self::CLOUDINARY_REFERENCE_PREFIX . $storedPublicId;
    }

    /** @return array{content:string,mime:string,extension:string} */
    public static function retrieve(string $reference): array
    {
        if (str_starts_with($reference, self::CLOUDINARY_REFERENCE_PREFIX)) {
            $publicId = self::cloudinaryPublicId($reference);
            if ($publicId === null) {
                throw new HttpException('No se encontró el comprobante de pago.', 404);
            }

            return self::retrieveCloudinary($publicId);
        }

        return self::retrieveLegacy($reference);
    }

    public static function delete(string $reference): void
    {
        if (str_starts_with($reference, self::CLOUDINARY_REFERENCE_PREFIX)) {
            $publicId = self::cloudinaryPublicId($reference);
            if ($publicId === null) {
                error_log('[Cloudinary payment receipt cleanup] Invalid asset reference.');
                return;
            }
            self::deleteCloudinaryAsset($publicId);

            return;
        }

        if (!preg_match('#^storage/payment-proofs/[a-f0-9]{48}\.(pdf|jpg|png|webp)$#D', $reference)) {
            return;
        }
        $path = self::legacyStoragePath($reference);
        if (is_file($path) && !unlink($path)) {
            error_log('[Payment receipt cleanup] Could not remove the temporary receipt file.');
        }
    }

    /** @return array{temporary_path:string,extension:string} */
    private static function validate(?array $file): array
    {
        if ($file === null || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            throw new HttpException('Se requiere un archivo de comprobante válido.', 422);
        }
        $temporaryPath = $file['tmp_name'] ?? null;
        if (!is_string($temporaryPath) || !is_uploaded_file($temporaryPath)) {
            throw new HttpException('El archivo recibido no es un comprobante válido.', 422);
        }
        $size = filesize($temporaryPath);
        if (!is_int($size) || $size < 1) {
            throw new HttpException('El comprobante está vacío o no se pudo leer.', 422);
        }
        if ($size > self::MAX_FILE_BYTES) {
            throw new HttpException('El comprobante no puede superar 5 MB.', 413);
        }

        $mime = (new \finfo(FILEINFO_MIME_TYPE))->file($temporaryPath);
        $extensions = [
            'application/pdf' => 'pdf',
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
        ];
        if (!is_string($mime) || !isset($extensions[$mime])) {
            throw new HttpException('El comprobante debe ser PDF, JPEG, PNG o WebP.', 422);
        }

        return ['temporary_path' => $temporaryPath, 'extension' => $extensions[$mime]];
    }

    /** @return array{content:string,mime:string,extension:string} */
    private static function retrieveCloudinary(string $publicId): array
    {
        $extension = strtolower((string) pathinfo($publicId, PATHINFO_EXTENSION));
        $mime = self::mimeForExtension($extension);
        if ($mime === null) {
            throw new HttpException('No se encontró el comprobante de pago.', 404);
        }

        try {
            $url = CloudinaryClientFactory::create()->uploadApi()->privateDownloadUrl(
                $publicId,
                $extension,
                [
                    'expires_at' => time() + 60,
                    'resource_type' => 'raw',
                    'type' => 'authenticated',
                ],
            );
        } catch (\Throwable $exception) {
            error_log('[Cloudinary payment receipt download] Could not create a signed download URL.');
            throw new HttpException('No se pudo preparar el comprobante para su consulta.', 502);
        }

        $urlParts = parse_url($url);
        if (
            !is_array($urlParts)
            || ($urlParts['scheme'] ?? null) !== 'https'
            || strtolower((string) ($urlParts['host'] ?? '')) !== 'api.cloudinary.com'
        ) {
            throw new HttpException('Cloudinary generó una dirección de comprobante no válida.', 502);
        }

        try {
            $response = (new Client([
                'allow_redirects' => false,
                'connect_timeout' => 5,
                'timeout' => 20,
                'verify' => true,
            ]))->request('GET', $url, [
                'http_errors' => false,
                'stream' => true,
            ]);
            if ($response->getStatusCode() !== 200) {
                error_log('[Cloudinary payment receipt download] Cloudinary did not return the receipt.');
                throw new HttpException('No se pudo descargar el comprobante desde Cloudinary.', 502);
            }

            $body = $response->getBody();
            $content = '';
            while (!$body->eof()) {
                $chunk = $body->read(8192);
                if (strlen($content) + strlen($chunk) > self::MAX_FILE_BYTES) {
                    throw new HttpException('El comprobante descargado supera el tamaño permitido.', 502);
                }
                $content .= $chunk;
            }
        } catch (\Throwable $exception) {
            if ($exception instanceof HttpException) {
                throw $exception;
            }
            error_log('[Cloudinary payment receipt download] Could not fetch the signed asset.');
            throw new HttpException('No se pudo descargar el comprobante desde Cloudinary.', 502);
        }
        if ($content === '') {
            throw new HttpException('Cloudinary devolvió un comprobante vacío.', 502);
        }

        $actualMime = (new \finfo(FILEINFO_MIME_TYPE))->buffer($content);
        if (!is_string($actualMime) || $actualMime !== $mime) {
            throw new HttpException('El archivo del comprobante no coincide con su formato esperado.', 502);
        }

        return ['content' => $content, 'mime' => $mime, 'extension' => $extension];
    }

    /** @return array{content:string,mime:string,extension:string} */
    private static function retrieveLegacy(string $reference): array
    {
        if (!preg_match('#^storage/payment-proofs/[a-f0-9]{48}\.(pdf|jpg|png|webp)$#D', $reference)) {
            throw new HttpException('Payment receipt not found.', 404);
        }
        $path = self::legacyStoragePath($reference);
        if (!is_file($path)) {
            throw new HttpException('No se encontró el archivo del comprobante.', 404);
        }
        $content = file_get_contents($path);
        $extension = strtolower((string) pathinfo($path, PATHINFO_EXTENSION));
        $mime = self::mimeForExtension($extension);
        $actualMime = is_string($content) ? (new \finfo(FILEINFO_MIME_TYPE))->buffer($content) : false;
        if (!is_string($content) || $mime === null || $actualMime !== $mime) {
            throw new HttpException('El archivo del comprobante no es válido.', 404);
        }

        return ['content' => $content, 'mime' => $mime, 'extension' => $extension];
    }

    private static function cloudinaryPublicId(string $reference): ?string
    {
        $publicId = substr($reference, strlen(self::CLOUDINARY_REFERENCE_PREFIX));
        $folderPrefix = self::paymentProofFolder() . '/';
        if (preg_match('#^(?:[A-Za-z0-9_-]+/)*[a-f0-9]{48}\.(pdf|jpg|png|webp)$#D', $publicId) !== 1) {
            return null;
        }
        $expectedSuffix = $folderPrefix . basename($publicId);
        if (
            $publicId !== basename($publicId)
            && $publicId !== $expectedSuffix
            && !str_ends_with($publicId, '/' . $expectedSuffix)
        ) {
            return null;
        }

        return $publicId;
    }

    private static function isExpectedCloudinaryPublicId(string $storedPublicId, string $requestedPublicId): bool
    {
        if (preg_match('#^(?:[A-Za-z0-9_-]+/)*[a-f0-9]{48}\.(pdf|jpg|png|webp)$#D', $storedPublicId) !== 1) {
            return false;
        }

        return basename($storedPublicId) === basename($requestedPublicId)
            && (
                $storedPublicId === $requestedPublicId
                || $storedPublicId === basename($requestedPublicId)
                || str_ends_with($storedPublicId, '/' . $requestedPublicId)
            );
    }

    private static function deleteCloudinaryAsset(string $publicId): void
    {
        try {
            $result = CloudinaryClientFactory::create()->uploadApi()->destroy($publicId, [
                'invalidate' => true,
                'resource_type' => 'raw',
                'type' => 'authenticated',
            ]);
            if (!in_array($result['result'] ?? null, ['ok', 'not found'], true)) {
                error_log('[Cloudinary payment receipt cleanup] Cloudinary did not confirm asset deletion.');
            }
        } catch (\Throwable) {
            error_log('[Cloudinary payment receipt cleanup] Could not delete the temporary asset.');
        }
    }

    private static function paymentProofFolder(): string
    {
        $folder = trim(Env::get('CLOUDINARY_FOLDER', 'design-lila') ?? 'design-lila', '/');
        if (
            $folder !== ''
            && preg_match('#^[A-Za-z0-9_-]+(?:/[A-Za-z0-9_-]+)*$#D', $folder) !== 1
        ) {
            throw new HttpException('La carpeta configurada para comprobantes de Cloudinary no es válida.', 503);
        }

        return ($folder === '' ? '' : $folder . '/') . 'payment-proofs';
    }

    private static function legacyStoragePath(string $reference): string
    {
        return dirname(__DIR__, 2) . DIRECTORY_SEPARATOR
            . str_replace('/', DIRECTORY_SEPARATOR, $reference);
    }

    private static function mimeForExtension(string $extension): ?string
    {
        return match ($extension) {
            'pdf' => 'application/pdf',
            'jpg' => 'image/jpeg',
            'png' => 'image/png',
            'webp' => 'image/webp',
            default => null,
        };
    }
}
