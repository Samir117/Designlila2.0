<?php

declare(strict_types=1);

namespace DesignLila\Seo;

use DesignLila\Blog\BlogService;
use DesignLila\Catalog\CatalogService;

final class SitemapService
{
    private const SITE_ORIGIN = 'https://www.designlila.com';

    public static function xml(): string
    {
        return self::render(
            CatalogService::listActiveProductSlugs(),
            CatalogService::listActiveCategorySlugs(),
            BlogService::listPublishedSlugs(),
        );
    }

    /**
     * @param list<string> $productSlugs
     * @param list<string> $categorySlugs
     * @param list<string> $articleSlugs
     */
    public static function render(
        array $productSlugs,
        array $categorySlugs,
        array $articleSlugs,
    ): string {
        $paths = [
            '/',
            '/blog/',
            '/categorias/',
            '/contacto/',
            '/nosotros/',
            '/politicas-privacidad/',
            '/terminosycondiciones/',
            '/tienda/',
        ];

        foreach ($productSlugs as $slug) {
            $paths[] = '/productos/' . rawurlencode($slug) . '/';
        }
        foreach ($categorySlugs as $slug) {
            $paths[] = '/categorias/' . rawurlencode($slug) . '/';
        }
        foreach ($articleSlugs as $slug) {
            $paths[] = '/blog/' . rawurlencode($slug) . '/';
        }

        $paths = array_values(array_unique($paths));
        $locations = array_map(
            static fn (string $path): string => htmlspecialchars(
                self::SITE_ORIGIN . $path,
                ENT_QUOTES | ENT_XML1,
                'UTF-8',
            ),
            $paths,
        );
        $entries = array_map(
            static fn (string $location): string => "  <url><loc>{$location}</loc></url>",
            $locations,
        );

        return implode("\n", [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
            ...$entries,
            '</urlset>',
            '',
        ]);
    }

    public static function robotsTxt(string $host): string
    {
        $hostname = parse_url('//' . $host, PHP_URL_HOST);
        $lines = ['User-agent: *', 'Allow: /'];

        if (is_string($hostname) && in_array(strtolower($hostname), ['designlila.com', 'www.designlila.com'], true)) {
            $lines[] = '';
            $lines[] = 'Sitemap: ' . self::SITE_ORIGIN . '/sitemap.xml';
        }

        return implode("\n", $lines) . "\n";
    }
}
