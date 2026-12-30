<?php

declare(strict_types=1);

namespace DesignLila\Seo;

final class LegacyProductRedirects
{
    private const PRODUCT_SLUGS = [
        'carpeta-prenatal-personalizada' => 'carpeta-prenatal-personalizada-ositos',
    ];

    public static function targetProductSlug(string $slug): string
    {
        return self::PRODUCT_SLUGS[$slug] ?? $slug;
    }
}
