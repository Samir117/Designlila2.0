<?php

declare(strict_types=1);

require_once dirname(__DIR__) . '/src/Seo/SitemapService.php';
require_once dirname(__DIR__) . '/src/Seo/SeoHtmlService.php';
require_once dirname(__DIR__) . '/src/Seo/LegacyProductRedirects.php';

use DesignLila\Seo\LegacyProductRedirects;
use DesignLila\Seo\SeoHtmlService;
use DesignLila\Seo\SitemapService;

$expect = static function (bool $condition, string $message): void {
    if (!$condition) {
        throw new RuntimeException($message);
    }
};

$shell = '<!doctype html><html><head><title>Design Lila</title></head><body><app-root></app-root></body></html>';
$metadata = SeoHtmlService::product([
    'slug' => 'bolsa-lila',
    'nombre' => 'Bolsa <Lila>',
    'meta_title' => 'Bolsa "Lila"',
    'meta_description' => 'Bolsa personalizada & segura.',
    'sku' => 'BOL-001',
    'categoria' => 'Bolsas',
    'precio' => '40000.00',
    'precio_oferta' => null,
    'in_stock' => 1,
    'images' => [['ruta' => 'https://res.cloudinary.com/example/image/upload/bolsa.jpg']],
    'variants' => [],
]);
$html = SeoHtmlService::apply($shell, $metadata);
$expect(str_contains($html, '<title>Bolsa &quot;Lila&quot;</title>'), 'The dynamic page title must be HTML-escaped.');
$expect(
    str_contains($html, 'href="https://www.designlila.com/productos/bolsa-lila/"'),
    'The product canonical URL must use the configured route and host.',
);
$expect(str_contains($html, 'content="index, follow"'), 'Public product pages must be indexable.');
$expect(
    !str_contains($html, 'name="description" content="Bolsa personalizada & segura."'),
    'Metadata text must be HTML-escaped.',
);
$expect(
    str_contains($html, 'name="description" content="Bolsa personalizada &amp; segura."'),
    'Ampersands in metadata must be encoded as HTML entities.',
);

if (preg_match('~<script id="page-structured-data" type="application/ld\+json">(.*?)</script>~s', $html, $matches) !== 1) {
    throw new RuntimeException('Product structured data was not inserted into the application shell.');
}
$schema = json_decode($matches[1], true, 512, JSON_THROW_ON_ERROR);
$expect(($schema['@type'] ?? null) === 'Product', 'Product pages must expose Product structured data.');
$expect(($schema['offers']['priceCurrency'] ?? null) === 'COP', 'Product offers must use COP.');
$expect(($schema['offers']['availability'] ?? null) === 'https://schema.org/InStock', 'Availability must reflect current inventory.');

$sitemap = SitemapService::render(['producto-nuevo'], ['categoria-nueva'], ['articulo-nuevo']);
$expect(
    str_contains($sitemap, '<loc>https://www.designlila.com/productos/producto-nuevo/</loc>'),
    'New active products must be included by the dynamic sitemap renderer.',
);
$expect(
    str_contains($sitemap, '<loc>https://www.designlila.com/blog/articulo-nuevo/</loc>'),
    'Published articles must be included by the dynamic sitemap renderer.',
);
$expect(
    LegacyProductRedirects::targetProductSlug('carpeta-prenatal-personalizada')
        === 'carpeta-prenatal-personalizada-ositos',
    'The legacy prenatal-folder URL must resolve to its current product slug.',
);
$expect(
    LegacyProductRedirects::targetProductSlug('producto-sin-cambio') === 'producto-sin-cambio',
    'Product slugs without an explicit legacy mapping must remain unchanged.',
);

echo "SEO rendering and dynamic sitemap checks passed." . PHP_EOL;
