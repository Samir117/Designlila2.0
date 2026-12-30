<?php

declare(strict_types=1);

namespace DesignLila\Seo;

use DateTimeZone;
use RuntimeException;

final class SeoHtmlService
{
    public static function home(): array
    {
        return self::page(
            '/',
            'Design Lila | Productos personalizados',
            'Encuentra productos personalizados en la tienda virtual de Design Lila.',
        );
    }

    public static function page(string $path, string $title, string $description): array
    {
        return self::metadata($title, $description, self::url($path), 'website');
    }

    /** @param array<string, mixed> $product
     *  @return array<string, mixed>
     */
    public static function product(array $product): array
    {
        $slug = (string) ($product['slug'] ?? '');
        $name = self::plainText($product['nombre'] ?? '');
        $title = trim((string) ($product['meta_title'] ?? '')) ?: "{$name} | Design Lila";
        $description = self::firstText(
            $product['meta_description'] ?? null,
            $product['descripcion_corta'] ?? null,
            $product['descripcion'] ?? null,
        ) ?: 'Descubre productos personalizados en la tienda virtual de Design Lila.';
        $canonical = self::url('/productos/' . rawurlencode($slug));
        $images = [];

        foreach (($product['images'] ?? []) as $image) {
            if (is_array($image)) {
                $url = self::absoluteHttpsUrl($image['ruta'] ?? null);
                if ($url !== null) {
                    $images[] = $url;
                }
            }
        }
        $images = array_values(array_unique($images));

        $basePrice = self::positivePrice($product['precio_oferta'] ?? null)
            ?? self::price($product['precio'] ?? null);
        $offers = [];
        $variants = $product['variants'] ?? [];
        if (is_array($variants) && $variants !== []) {
            foreach ($variants as $variant) {
                if (!is_array($variant)) {
                    continue;
                }
                $price = self::positivePrice($variant['precio'] ?? null) ?? $basePrice;
                if ($price === null) {
                    continue;
                }
                $offers[] = self::offer(
                    $canonical,
                    $price,
                    (int) ($variant['in_stock'] ?? 0) === 1,
                    (string) ($variant['sku'] ?? ''),
                    (string) ($variant['nombre'] ?? ''),
                );
            }
        } elseif ($basePrice !== null) {
            $offers[] = self::offer(
                $canonical,
                $basePrice,
                (int) ($product['in_stock'] ?? 0) === 1,
                (string) ($product['sku'] ?? ''),
                $name,
            );
        }

        $schema = [
            '@context' => 'https://schema.org',
            '@type' => 'Product',
            '@id' => $canonical . '#product',
            'name' => $name,
            'description' => $description,
            'url' => $canonical,
            'brand' => ['@type' => 'Brand', 'name' => 'Design Lila'],
        ];
        if ($images !== []) {
            $schema['image'] = $images;
        }
        if (trim((string) ($product['sku'] ?? '')) !== '') {
            $schema['sku'] = trim((string) $product['sku']);
        }
        if (trim((string) ($product['categoria'] ?? '')) !== '') {
            $schema['category'] = trim((string) $product['categoria']);
        }
        if ($offers !== []) {
            $schema['offers'] = count($offers) === 1 ? $offers[0] : $offers;
        }

        return self::metadata($title, $description, $canonical, 'product', $images[0] ?? null, $schema);
    }

    /** @param array<string, mixed> $category
     *  @return array<string, mixed>
     */
    public static function category(array $category): array
    {
        $name = self::plainText($category['nombre'] ?? '');
        $description = self::firstText(
            $category['meta_description'] ?? null,
            $category['descripcion'] ?? null,
        ) ?: "Explora los productos de {$name} en Design Lila.";
        $canonical = self::url('/categorias/' . rawurlencode((string) ($category['slug'] ?? '')));

        return self::metadata(
            trim((string) ($category['meta_title'] ?? '')) ?: "{$name} | Design Lila",
            $description,
            $canonical,
            'website',
            self::absoluteHttpsUrl($category['imagen'] ?? null),
            [
                '@context' => 'https://schema.org',
                '@type' => 'CollectionPage',
                '@id' => $canonical . '#webpage',
                'url' => $canonical,
                'name' => $name,
                'description' => $description,
                'inLanguage' => 'es-CO',
                'isPartOf' => ['@id' => SitemapService::SITE_ORIGIN . '/#website'],
            ],
        );
    }

    /** @param array<string, mixed> $article
     *  @return array<string, mixed>
     */
    public static function article(array $article): array
    {
        $slug = (string) ($article['slug'] ?? '');
        $headline = self::plainText($article['title'] ?? '');
        $description = self::firstText(
            $article['meta_description'] ?? null,
            $article['excerpt'] ?? null,
            $article['content'] ?? null,
        );
        $canonical = self::url('/blog/' . rawurlencode($slug));
        $image = self::absoluteHttpsUrl($article['cover_image'] ?? null);
        $schema = [
            '@context' => 'https://schema.org',
            '@type' => 'BlogPosting',
            '@id' => $canonical . '#blogposting',
            'url' => $canonical,
            'mainEntityOfPage' => ['@type' => 'WebPage', '@id' => $canonical],
            'headline' => $headline,
            'description' => $description,
            'inLanguage' => 'es-CO',
            'publisher' => ['@id' => SitemapService::SITE_ORIGIN . '/#organization'],
        ];
        if ($image !== null) {
            $schema['image'] = [$image];
        }
        if (trim((string) ($article['author'] ?? '')) !== '') {
            $schema['author'] = [
                '@type' => 'Person',
                'name' => trim((string) $article['author']),
            ];
        }
        if (trim((string) ($article['category'] ?? '')) !== '') {
            $schema['articleSection'] = trim((string) $article['category']);
        }
        if (is_array($article['tags'] ?? null) && $article['tags'] !== []) {
            $schema['keywords'] = $article['tags'];
        }
        $publishedAt = self::dateTime($article['published_at'] ?? null);
        $modifiedAt = self::dateTime($article['updated_at'] ?? null);
        if ($publishedAt !== null) {
            $schema['datePublished'] = $publishedAt;
        }
        if ($modifiedAt !== null) {
            $schema['dateModified'] = $modifiedAt;
        }

        return self::metadata(
            trim((string) ($article['meta_title'] ?? '')) ?: "{$headline} | Blog Design Lila",
            $description,
            $canonical,
            'article',
            $image,
            $schema,
        );
    }

    public static function apply(string $html, array $metadata): string
    {
        $title = self::plainText($metadata['title'] ?? '');
        $description = self::plainText($metadata['description'] ?? '');
        $canonical = (string) ($metadata['canonical'] ?? '');
        $type = (string) ($metadata['type'] ?? 'website');
        if ($title === '' || $description === '' || !self::isCanonicalUrl($canonical)) {
            throw new RuntimeException('SEO metadata is incomplete or has an invalid canonical URL.');
        }

        $titleCount = 0;
        $html = preg_replace_callback(
            '~<title\b[^>]*>.*?</title>~is',
            static fn(): string => '<title>' . self::escape($title) . '</title>',
            $html,
            1,
            $titleCount,
        ) ?? '';
        if ($titleCount !== 1) {
            throw new RuntimeException('The application shell must contain exactly one title element.');
        }

        $tags = [
            '<meta name="description" content="' . self::escape($description) . '" />',
            '<meta name="robots" content="index, follow" />',
            '<link id="page-canonical" rel="canonical" href="' . self::escape($canonical) . '" />',
            '<meta property="og:type" content="' . self::escape($type) . '" />',
            '<meta property="og:title" content="' . self::escape($title) . '" />',
            '<meta property="og:description" content="' . self::escape($description) . '" />',
            '<meta property="og:url" content="' . self::escape($canonical) . '" />',
            '<meta name="twitter:card" content="' . (isset($metadata['image']) ? 'summary_large_image' : 'summary') . '" />',
            '<meta name="twitter:title" content="' . self::escape($title) . '" />',
            '<meta name="twitter:description" content="' . self::escape($description) . '" />',
        ];
        if (is_string($metadata['image'] ?? null)) {
            $tags[] = '<meta property="og:image" content="' . self::escape($metadata['image']) . '" />';
            $tags[] = '<meta name="twitter:image" content="' . self::escape($metadata['image']) . '" />';
        }
        if (is_array($metadata['schema'] ?? null)) {
            $schema = json_encode(
                $metadata['schema'],
                JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG
                    | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_THROW_ON_ERROR,
            );
            $tags[] = '<script id="page-structured-data" type="application/ld+json">' . $schema . '</script>';
        }

        $headCount = 0;
        $html = preg_replace_callback(
            '~</head>~i',
            static fn(): string => implode("\n    ", $tags) . "\n  </head>",
            $html,
            1,
            $headCount,
        ) ?? '';
        if ($headCount !== 1) {
            throw new RuntimeException('The application shell must contain exactly one closing head element.');
        }

        return $html;
    }

    /** @return array<string, mixed> */
    private static function metadata(
        string $title,
        string $description,
        string $canonical,
        string $type,
        ?string $image = null,
        ?array $schema = null,
    ): array {
        return [
            'title' => self::plainText($title),
            'description' => mb_substr(self::plainText($description), 0, 320),
            'canonical' => $canonical,
            'type' => $type,
            'image' => $image,
            'schema' => $schema,
        ];
    }

    private static function offer(
        string $url,
        string $price,
        bool $inStock,
        string $sku,
        string $name,
    ): array {
        $offer = [
            '@type' => 'Offer',
            'url' => $url,
            'priceCurrency' => 'COP',
            'price' => $price,
            'availability' => 'https://schema.org/' . ($inStock ? 'InStock' : 'OutOfStock'),
            'itemCondition' => 'https://schema.org/NewCondition',
        ];
        if (trim($sku) !== '') {
            $offer['sku'] = trim($sku);
        }
        if (trim($name) !== '') {
            $offer['name'] = trim($name);
        }

        return $offer;
    }

    private static function positivePrice(mixed $value): ?string
    {
        $price = self::price($value);

        return $price !== null && (float) $price > 0 ? $price : null;
    }

    private static function price(mixed $value): ?string
    {
        if (!is_string($value) && !is_int($value) && !is_float($value)) {
            return null;
        }

        $price = trim((string) $value);

        return preg_match('/^\d+(?:\.\d{1,2})?$/D', $price) === 1 ? $price : null;
    }

    private static function firstText(mixed ...$values): string
    {
        foreach ($values as $value) {
            $text = self::plainText($value);
            if ($text !== '') {
                return mb_substr($text, 0, 320);
            }
        }

        return '';
    }

    private static function plainText(mixed $value): string
    {
        if (!is_string($value)) {
            return '';
        }

        $decoded = html_entity_decode(strip_tags($value), ENT_QUOTES | ENT_HTML5, 'UTF-8');

        return trim(preg_replace('/\s+/u', ' ', $decoded) ?? '');
    }

    private static function absoluteHttpsUrl(mixed $value): ?string
    {
        if (!is_string($value) || trim($value) === '') {
            return null;
        }
        $value = trim($value);
        if (str_starts_with($value, '/')) {
            return SitemapService::SITE_ORIGIN . $value;
        }
        $parts = parse_url($value);

        return is_array($parts)
            && ($parts['scheme'] ?? null) === 'https'
            && isset($parts['host'])
            && !isset($parts['user'])
            && !isset($parts['pass'])
            ? $value
            : null;
    }

    private static function dateTime(mixed $value): ?string
    {
        if (!is_string($value) || trim($value) === '') {
            return null;
        }
        $date = date_create_immutable($value, new DateTimeZone('America/Bogota'));

        return $date === false ? null : $date->format(DATE_ATOM);
    }

    private static function url(string $path): string
    {
        $path = '/' . ltrim($path, '/');

        return rtrim(SitemapService::SITE_ORIGIN, '/') . rtrim($path, '/') . '/';
    }

    private static function isCanonicalUrl(string $url): bool
    {
        $parts = parse_url($url);

        return is_array($parts)
            && ($parts['scheme'] ?? null) === 'https'
            && ($parts['host'] ?? null) === 'www.designlila.com'
            && !isset($parts['user'])
            && !isset($parts['pass'])
            && !isset($parts['query'])
            && !isset($parts['fragment']);
    }

    private static function escape(string $value): string
    {
        return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }
}
