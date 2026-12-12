<?php

declare(strict_types=1);

namespace DesignLila\Media;

use Cloudinary\Cloudinary;
use DesignLila\Config\Env;
use DesignLila\Support\HttpException;

final class CloudinaryClientFactory
{
    public static function create(): Cloudinary
    {
        $cloudName = Env::get('CLOUDINARY_CLOUD_NAME');
        $apiKey = Env::get('CLOUDINARY_API_KEY');
        $apiSecret = Env::get('CLOUDINARY_API_SECRET');
        if (!$cloudName || !$apiKey || !$apiSecret) {
            throw new HttpException(
                'La carga de archivos no está configurada. Completa las credenciales de Cloudinary en el backend.',
                503,
            );
        }

        return new Cloudinary([
            'cloud' => ['cloud_name' => $cloudName, 'api_key' => $apiKey, 'api_secret' => $apiSecret],
            'url' => ['secure' => true],
        ]);
    }
}
