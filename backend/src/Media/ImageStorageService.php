<?php

declare(strict_types=1);

namespace DesignLila\Media;

use Cloudinary\Cloudinary;
use DesignLila\Config\Env;
use DesignLila\Support\HttpException;

final class ImageStorageService
{
    private const MAX_FILES = 5;
    private const MAX_FILE_BYTES = 10 * 1024 * 1024;
    private const MAX_TOTAL_BYTES = 25 * 1024 * 1024;
    private const MAX_IMAGE_PIXELS = 50_000_000;

    /** @param list<array<string, mixed>> $files
     *  @return list<array{name:string,url:string,mime_type:string,size_bytes:int,width:int,height:int}>
     */
    public static function upload(array $files): array
    {
        if ($files === []) {
            throw new HttpException('Selecciona al menos una imagen para subir.', 422);
        }
        if (count($files) > self::MAX_FILES) {
            throw new HttpException('Puedes subir un máximo de 5 imágenes por operación.', 422);
        }

        $validated = [];
        $totalBytes = 0;
        foreach ($files as $file) {
            $validatedFile = self::validate($file);
            $totalBytes += $validatedFile['size'];
            if ($totalBytes > self::MAX_TOTAL_BYTES) {
                throw new HttpException('El tamaño total de las imágenes no puede superar 25 MiB.', 413);
            }
            $validated[] = $validatedFile;
        }

        $images = [];
        $cloudinary = self::client();
        $folder = trim(Env::get('CLOUDINARY_FOLDER', 'design-lila') ?? 'design-lila', '/');
        foreach ($validated as $file) {
            try {
                $result = $cloudinary->uploadApi()->upload($file['temporary_path'], [
                    'folder' => $folder,
                    'resource_type' => 'image',
                    'allowed_formats' => ['jpg', 'png', 'webp'],
                    'unique_filename' => true,
                    'use_filename' => false,
                    'overwrite' => false,
                ]);
            } catch (\Throwable $exception) {
                error_log('[cloudinary upload] ' . $exception->getMessage());
                throw new HttpException('No se pudo guardar una imagen en Cloudinary. Inténtalo de nuevo.', 502);
            }

            $url = $result['secure_url'] ?? null;
            if (!is_string($url) || !str_starts_with($url, 'https://')) {
                throw new HttpException('Cloudinary devolvió una URL de imagen no válida.', 502);
            }
            $images[] = [
                    'name' => $file['name'],
                    'url' => $url,
                    'mime_type' => $file['mime_type'],
                    'size_bytes' => $file['size'],
                    'width' => $file['width'],
                    'height' => $file['height'],
                ];
        }

        return $images;
    }

    public static function stream(string $filename): never
    {
        throw new HttpException('Las imágenes se sirven directamente desde Cloudinary.', 404);
    }

    public static function deleteCloudinaryImage(string $url): void
    {
        $publicId = self::publicIdFromUrl($url);
        if ($publicId === null) {
            return;
        }

        try {
            $result = self::client()->uploadApi()->destroy($publicId, [
                'invalidate' => true,
                'resource_type' => 'image',
                'type' => 'upload',
            ]);
            if (!in_array($result['result'] ?? null, ['ok', 'not found'], true)) {
                error_log('[cloudinary delete] Cloudinary did not confirm asset deletion.');
            }
        } catch (\Throwable $exception) {
            error_log('[cloudinary delete] ' . $exception->getMessage());
        }
    }

    private static function publicIdFromUrl(string $url): ?string
    {
        $cloudName = Env::get('CLOUDINARY_CLOUD_NAME');
        $parts = parse_url($url);
        if (
            !$cloudName
            || !is_array($parts)
            || strtolower((string) ($parts['host'] ?? '')) !== 'res.cloudinary.com'
        ) {
            return null;
        }

        $segments = array_values(array_filter(
            explode('/', rawurldecode((string) ($parts['path'] ?? ''))),
            static fn (string $segment): bool => $segment !== '',
        ));
        if (
            count($segments) < 5
            || $segments[0] !== $cloudName
            || $segments[1] !== 'image'
            || $segments[2] !== 'upload'
        ) {
            return null;
        }

        $publicIdSegments = array_slice($segments, 3);
        if (preg_match('/^v\d+$/', $publicIdSegments[0]) === 1) {
            array_shift($publicIdSegments);
        }
        if ($publicIdSegments === []) {
            return null;
        }

        $last = array_key_last($publicIdSegments);
        $publicIdSegments[$last] = (string) preg_replace('/\.[a-z0-9]+$/i', '', $publicIdSegments[$last]);
        $publicId = implode('/', $publicIdSegments);
        $folder = trim(Env::get('CLOUDINARY_FOLDER', 'design-lila') ?? 'design-lila', '/');
        if ($folder !== '' && !str_starts_with($publicId, $folder . '/')) {
            return null;
        }

        return $publicId;
    }

    private static function client(): Cloudinary
    {
        $cloudName = Env::get('CLOUDINARY_CLOUD_NAME');
        $apiKey = Env::get('CLOUDINARY_API_KEY');
        $apiSecret = Env::get('CLOUDINARY_API_SECRET');
        if (!$cloudName || !$apiKey || !$apiSecret) {
            throw new HttpException('La carga de imágenes no está configurada. Completa las credenciales de Cloudinary en el backend.', 503);
        }

        return new Cloudinary([
            'cloud' => ['cloud_name' => $cloudName, 'api_key' => $apiKey, 'api_secret' => $apiSecret],
            'url' => ['secure' => true],
        ]);
    }

    /** @param array<string, mixed> $file
     *  @return array{temporary_path:string,name:string,mime_type:string,extension:string,size:int,width:int,height:int}
     */
    private static function validate(array $file): array
    {
        $error = $file['error'] ?? UPLOAD_ERR_NO_FILE;
        if (!is_int($error) || $error !== UPLOAD_ERR_OK) {
            $status = in_array($error, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE, UPLOAD_ERR_PARTIAL], true)
                ? 413
                : 422;
            throw new HttpException(
                $status === 413
                    ? 'Una imagen supera el límite de carga del servidor. Reduce su tamaño o ajusta la configuración PHP.'
                    : 'No se pudo recibir una de las imágenes seleccionadas.',
                $status,
            );
        }

        $temporaryPath = $file['tmp_name'] ?? null;
        $originalName = $file['name'] ?? null;
        if (
            !is_string($temporaryPath)
            || !is_uploaded_file($temporaryPath)
            || !is_string($originalName)
        ) {
            throw new HttpException('El archivo recibido no es una imagen válida.', 422);
        }

        $size = filesize($temporaryPath);
        if (!is_int($size) || $size < 1) {
            throw new HttpException('La imagen está vacía o no se pudo leer.', 422);
        }
        if ($size > self::MAX_FILE_BYTES) {
            throw new HttpException('Cada imagen debe pesar como máximo 10 MiB.', 413);
        }

        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mimeType = $finfo->file($temporaryPath);
        $allowedTypes = [
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
        ];
        if (!is_string($mimeType) || !isset($allowedTypes[$mimeType])) {
            throw new HttpException('Solo se permiten imágenes JPG, PNG o WebP.', 422);
        }

        $imageInfo = @getimagesize($temporaryPath);
        if (
            !is_array($imageInfo)
            || ($imageInfo['mime'] ?? null) !== $mimeType
            || !isset($imageInfo[0], $imageInfo[1])
            || !is_int($imageInfo[0])
            || !is_int($imageInfo[1])
            || $imageInfo[0] < 1
            || $imageInfo[1] < 1
            || $imageInfo[0] * $imageInfo[1] > self::MAX_IMAGE_PIXELS
        ) {
            throw new HttpException('La imagen está dañada o sus dimensiones superan el límite permitido.', 422);
        }

        $safeName = basename(str_replace('\\', '/', $originalName));
        if (!mb_check_encoding($safeName, 'UTF-8')) {
            $safeName = 'imagen';
        }

        return [
            'temporary_path' => $temporaryPath,
            'name' => $safeName,
            'mime_type' => $mimeType,
            'extension' => $allowedTypes[$mimeType],
            'size' => $size,
            'width' => $imageInfo[0],
            'height' => $imageInfo[1],
        ];
    }
}
