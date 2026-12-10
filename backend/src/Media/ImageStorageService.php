<?php

declare(strict_types=1);

namespace DesignLila\Media;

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

        $directory = dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'storage'
            . DIRECTORY_SEPARATOR . 'images';
        if (!is_dir($directory) && !mkdir($directory, 0750, true) && !is_dir($directory)) {
            throw new \RuntimeException('Unable to create image storage.');
        }

        $savedPaths = [];
        $images = [];
        try {
            foreach ($validated as $file) {
                $filename = bin2hex(random_bytes(16)) . '.' . $file['extension'];
                $absolutePath = $directory . DIRECTORY_SEPARATOR . $filename;
                if (!move_uploaded_file($file['temporary_path'], $absolutePath)) {
                    throw new \RuntimeException('Unable to save uploaded image.');
                }
                $savedPaths[] = $absolutePath;
                if (!chmod($absolutePath, 0640)) {
                    throw new \RuntimeException('Unable to set uploaded image permissions.');
                }
                $images[] = [
                    'name' => $file['name'],
                    'url' => '/api/v1/media/images/' . $filename,
                    'mime_type' => $file['mime_type'],
                    'size_bytes' => $file['size'],
                    'width' => $file['width'],
                    'height' => $file['height'],
                ];
            }
        } catch (\Throwable $exception) {
            foreach ($savedPaths as $path) {
                if (is_file($path) && !unlink($path)) {
                    error_log('[image storage] Unable to remove an incomplete upload.');
                }
            }
            throw $exception;
        }

        return $images;
    }

    public static function stream(string $filename): never
    {
        if (!preg_match('/\A[a-f0-9]{32}\.(?:jpg|png|webp)\z/D', $filename)) {
            throw new HttpException('La imagen solicitada no existe.', 404);
        }

        $path = dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'storage'
            . DIRECTORY_SEPARATOR . 'images' . DIRECTORY_SEPARATOR . $filename;
        if (!is_file($path) || !is_readable($path)) {
            throw new HttpException('La imagen solicitada no existe.', 404);
        }

        $mimeType = match (pathinfo($filename, PATHINFO_EXTENSION)) {
            'jpg' => 'image/jpeg',
            'png' => 'image/png',
            'webp' => 'image/webp',
        };
        header('Content-Type: ' . $mimeType);
        header('Content-Length: ' . (string) filesize($path));
        header('Cache-Control: public, max-age=31536000, immutable');
        header('X-Content-Type-Options: nosniff');
        readfile($path);
        exit;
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
