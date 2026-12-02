<?php

declare(strict_types=1);

namespace DesignLila\Orders;

use DesignLila\Config\Env;
use DesignLila\Database\Connection;
use DesignLila\Support\HttpException;
use DesignLila\Support\SmtpMailer;
use PDO;

final class DigitalDownloadsService
{
    /** @return list<array{name:string,token:string,expires_at:string,max_downloads:int,downloads_used:int}> */
    public static function grantForOrder(PDO $pdo, int $orderId, int $paymentId): array
    {
        $details = $pdo->prepare(
            'SELECT id, producto_id, variante_id, nombre_producto, tipo_entrega
             FROM detalle_pedido WHERE pedido_id = :order_id ORDER BY id'
        );
        $details->execute(['order_id' => $orderId]);
        $downloads = [];

        foreach ($details->fetchAll() as $detail) {
            if ($detail['tipo_entrega'] !== 'digital') {
                continue;
            }
            if ($detail['producto_id'] === null) {
                throw new HttpException('A digital product in this order no longer exists.', 409);
            }
            $files = $pdo->prepare(
                'SELECT id, nombre_original, ruta_privada, mime_type, tamano_bytes,
                        max_descargas, vigencia_dias
                 FROM producto_archivos_digitales
                 WHERE producto_id = :product_id AND estado = 1
                   AND (variante_id IS NULL OR variante_id = :variant_id)
                 ORDER BY id FOR UPDATE'
            );
            $files->execute([
                'product_id' => $detail['producto_id'],
                'variant_id' => $detail['variante_id'],
            ]);
            $productFiles = $files->fetchAll();
            if ($productFiles === []) {
                throw new HttpException('A digital product in this order has no active downloadable files.', 409);
            }

            foreach ($productFiles as $file) {
                $path = self::storagePath($file['ruta_privada'], (int) $detail['producto_id']);
                $finfo = new \finfo(FILEINFO_MIME_TYPE);
                if (
                    !is_file($path)
                    || !is_readable($path)
                    || filesize($path) !== (int) $file['tamano_bytes']
                    || $finfo->file($path) !== $file['mime_type']
                ) {
                    throw new HttpException('A digital product file is missing or invalid.', 409);
                }
                $placeholderToken = bin2hex(random_bytes(32));
                $validityDays = (int) $file['vigencia_dias'];
                $statement = $pdo->prepare(
                    "INSERT INTO pedido_descargas
                     (detalle_pedido_id, archivo_id, pago_id, token_hash, max_descargas, descargas_realizadas, expira_at)
                     VALUES (:detail_id, :file_id, :payment_id, :token_hash, :max_downloads, 0,
                             DATE_ADD(CURRENT_TIMESTAMP, INTERVAL {$validityDays} DAY))"
                );
                $statement->execute([
                    'detail_id' => $detail['id'],
                    'file_id' => $file['id'],
                    'payment_id' => $paymentId,
                    'token_hash' => hash('sha256', $placeholderToken),
                    'max_downloads' => $file['max_descargas'],
                ]);
                $accessId = (int) $pdo->lastInsertId();
                $token = self::tokenForAccess($accessId);
                $pdo->prepare('UPDATE pedido_descargas SET token_hash = :hash WHERE id = :id')
                    ->execute(['hash' => hash('sha256', $token), 'id' => $accessId]);
                $expiry = $pdo->prepare(
                    "SELECT DATE_FORMAT(expira_at, '%Y-%m-%d %H:%i:%s')
                     FROM pedido_descargas WHERE id = :id"
                );
                $expiry->execute(['id' => $accessId]);
                $expiresAt = $expiry->fetchColumn();
                if (!is_string($expiresAt)) {
                    throw new \RuntimeException('Unable to read digital download expiration.');
                }
                $downloads[] = [
                    'name' => $file['nombre_original'],
                    'token' => $token,
                    'expires_at' => $expiresAt,
                    'max_downloads' => (int) $file['max_descargas'],
                    'downloads_used' => 0,
                ];
            }
        }

        return $downloads;
    }

    public static function revokeForOrder(PDO $pdo, int $orderId): void
    {
        $statement = $pdo->prepare(
            'UPDATE pedido_descargas pd
             JOIN detalle_pedido dp ON dp.id = pd.detalle_pedido_id
             SET pd.revocada_at = CURRENT_TIMESTAMP
             WHERE dp.pedido_id = :order_id AND pd.revocada_at IS NULL'
        );
        $statement->execute(['order_id' => $orderId]);
    }

    public static function resendForOrder(int $orderId): void
    {
        $pdo = Connection::get();
        $pdo->beginTransaction();
        try {
            $orderQuery = $pdo->prepare(
                'SELECT id, referencia, nombre_cliente, email_cliente, estado
                 FROM pedidos WHERE id = :id FOR UPDATE'
            );
            $orderQuery->execute(['id' => $orderId]);
            $order = $orderQuery->fetch();
            if (!is_array($order)) {
                throw new HttpException('Order not found.', 404);
            }
            if (in_array($order['estado'], ['cancelado', 'reembolsado'], true)) {
                throw new HttpException('Digital downloads cannot be sent for a cancelled or refunded order.', 409);
            }
            $statement = $pdo->prepare(
                'SELECT pd.id, pd.token_hash, pd.max_descargas, pd.descargas_realizadas, pd.expira_at,
                        df.nombre_original
                 FROM pedido_descargas pd
                 JOIN detalle_pedido dp ON dp.id = pd.detalle_pedido_id
                 JOIN producto_archivos_digitales df ON df.id = pd.archivo_id
                 JOIN pagos pa ON pa.id = pd.pago_id
                 WHERE dp.pedido_id = :order_id AND pd.revocada_at IS NULL
                   AND pd.expira_at > CURRENT_TIMESTAMP AND pa.estado = \'aprobado\'
                 ORDER BY pd.id FOR UPDATE'
            );
            $statement->execute(['order_id' => $orderId]);
            $rows = $statement->fetchAll();
            if ($rows === []) {
                throw new HttpException('This order has no active digital downloads to resend.', 409);
            }
            $downloads = [];
            foreach ($rows as $row) {
                $token = self::tokenForAccess((int) $row['id']);
                if (!hash_equals($row['token_hash'], hash('sha256', $token))) {
                    throw new HttpException(
                        'DOWNLOAD_TOKEN_SECRET changed; restore the original secret before resending links.',
                        503,
                    );
                }
                $downloads[] = [
                    'name' => $row['nombre_original'],
                    'token' => $token,
                    'expires_at' => $row['expira_at'],
                    'max_downloads' => (int) $row['max_descargas'],
                    'downloads_used' => (int) $row['descargas_realizadas'],
                ];
            }
            $pdo->commit();
        } catch (\Throwable $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $exception;
        }

        SmtpMailer::sendDigitalDownloads(
            $order['email_cliente'],
            $order['nombre_cliente'],
            $order['referencia'],
            $downloads,
        );
    }

    public static function stream(string $token): never
    {
        if (!preg_match('/^[a-f0-9]{64}$/D', $token)) {
            throw new HttpException('Download link is invalid or unavailable.', 404);
        }

        $pdo = Connection::get();
        $pdo->beginTransaction();
        try {
            $statement = $pdo->prepare(
                'SELECT pd.id, pd.max_descargas, pd.descargas_realizadas, pd.expira_at,
                        pd.revocada_at, pa.estado AS payment_status, pe.estado AS order_status,
                        df.producto_id, df.nombre_original, df.ruta_privada, df.mime_type, df.tamano_bytes
                 FROM pedido_descargas pd
                 JOIN detalle_pedido dp ON dp.id = pd.detalle_pedido_id
                 JOIN pagos pa ON pa.id = pd.pago_id
                 JOIN pedidos pe ON pe.id = dp.pedido_id
                 JOIN producto_archivos_digitales df ON df.id = pd.archivo_id
                 WHERE pd.token_hash = :token_hash LIMIT 1 FOR UPDATE'
            );
            $statement->execute(['token_hash' => hash('sha256', $token)]);
            $access = $statement->fetch();
            if (!is_array($access)) {
                self::logEvent($pdo, null, 'token_invalido');
                $pdo->commit();
                throw new HttpException('Download link is invalid or unavailable.', 404);
            }
            $accessId = (int) $access['id'];
            if (
                $access['revocada_at'] !== null
                || in_array($access['order_status'], ['cancelado', 'reembolsado'], true)
            ) {
                self::logEvent($pdo, $accessId, 'acceso_revocado');
                $pdo->commit();
                throw new HttpException('Download access has been revoked.', 410);
            }
            if ($access['payment_status'] !== 'aprobado') {
                self::logEvent($pdo, $accessId, 'pago_no_aprobado');
                $pdo->commit();
                throw new HttpException('Payment is not approved for this download.', 403);
            }
            $expired = $pdo->prepare(
                'SELECT expira_at <= CURRENT_TIMESTAMP FROM pedido_descargas WHERE id = :id'
            );
            $expired->execute(['id' => $accessId]);
            if ((int) $expired->fetchColumn() === 1) {
                self::logEvent($pdo, $accessId, 'acceso_expirado');
                $pdo->commit();
                throw new HttpException('Download access has expired.', 410);
            }
            if ((int) $access['descargas_realizadas'] >= (int) $access['max_descargas']) {
                self::logEvent($pdo, $accessId, 'limite_superado');
                $pdo->commit();
                throw new HttpException('Download limit has been reached.', 410);
            }

            try {
                $path = self::storagePath($access['ruta_privada'], (int) $access['producto_id']);
            } catch (HttpException $exception) {
                self::logEvent($pdo, $accessId, 'archivo_no_disponible');
                $pdo->commit();
                throw $exception;
            }
            if (!is_file($path) || !is_readable($path)) {
                self::logEvent($pdo, $accessId, 'archivo_no_disponible');
                $pdo->commit();
                throw new HttpException('Digital file is unavailable.', 404);
            }
            $finfo = new \finfo(FILEINFO_MIME_TYPE);
            $actualMime = $finfo->file($path);
            if (
                !is_string($actualMime)
                || $actualMime !== $access['mime_type']
                || !in_array($access['mime_type'], ['application/pdf', 'application/zip', 'application/x-zip-compressed'], true)
            ) {
                self::logEvent($pdo, $accessId, 'archivo_no_disponible');
                $pdo->commit();
                throw new HttpException('Digital file is unavailable.', 404);
            }
            $handle = fopen($path, 'rb');
            if ($handle === false) {
                self::logEvent($pdo, $accessId, 'archivo_no_disponible');
                $pdo->commit();
                throw new HttpException('Digital file is unavailable.', 404);
            }
            $size = filesize($path);
            if (!is_int($size) || $size !== (int) $access['tamano_bytes']) {
                fclose($handle);
                self::logEvent($pdo, $accessId, 'archivo_no_disponible');
                $pdo->commit();
                throw new HttpException('Digital file is unavailable.', 404);
            }

            $pdo->prepare(
                'UPDATE pedido_descargas
                 SET descargas_realizadas = descargas_realizadas + 1,
                     ultima_descarga_at = CURRENT_TIMESTAMP WHERE id = :id'
            )->execute(['id' => $accessId]);
            self::logEvent($pdo, $accessId, 'descarga_exitosa');
            $pdo->commit();
        } catch (\Throwable $exception) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $exception;
        }

        $filename = preg_replace('/[\x00-\x1F\x7F]/', '_', $access['nombre_original']) ?? 'download';
        $filename = str_replace(['"', '\\'], '_', $filename);
        header('Content-Type: ' . $access['mime_type']);
        header('Content-Disposition: attachment; filename="' . $filename . '"; filename*=UTF-8\'\'' . rawurlencode($access['nombre_original']));
        header('Content-Length: ' . $size);
        header('X-Content-Type-Options: nosniff');
        header('Cache-Control: no-store, private');
        header('Pragma: no-cache');
        $bytesSent = fpassthru($handle);
        fclose($handle);
        if ($bytesSent === false) {
            error_log('Unable to stream digital download access ' . $accessId . '.');
        }
        exit;
    }

    private static function logEvent(PDO $pdo, ?int $accessId, string $result): void
    {
        $statement = $pdo->prepare(
            'INSERT INTO pedido_descargas_eventos (pedido_descarga_id, resultado)
             VALUES (:access_id, :result)'
        );
        $statement->execute(['access_id' => $accessId, 'result' => $result]);
    }

    private static function tokenForAccess(int $accessId): string
    {
        return hash_hmac('sha256', 'designlila-digital-download-v1:' . $accessId, self::tokenSecret());
    }

    private static function tokenSecret(): string
    {
        $secret = Env::get('DOWNLOAD_TOKEN_SECRET');
        if (!is_string($secret) || strlen($secret) < 32) {
            throw new HttpException('DOWNLOAD_TOKEN_SECRET must be configured with at least 32 characters.', 503);
        }

        return $secret;
    }

    private static function storagePath(string $relativePath, int $productId): string
    {
        if (!preg_match('#^storage/digital-products/([1-9][0-9]*)/[a-f0-9]{48}\.(pdf|zip)$#D', $relativePath, $matches)) {
            throw new HttpException('Digital file is unavailable.', 404);
        }
        if ((int) $matches[1] !== $productId) {
            throw new HttpException('Digital file is unavailable.', 404);
        }

        return dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'storage' . DIRECTORY_SEPARATOR
            . 'digital-products' . DIRECTORY_SEPARATOR . $matches[1] . DIRECTORY_SEPARATOR
            . substr($relativePath, strrpos($relativePath, '/') + 1);
    }
}
