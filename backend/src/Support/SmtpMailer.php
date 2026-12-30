<?php

declare(strict_types=1);

namespace DesignLila\Support;

use DesignLila\Config\Env;
use PHPMailer\PHPMailer\Exception as PHPMailerException;
use PHPMailer\PHPMailer\PHPMailer;
use RuntimeException;

final class SmtpMailer
{
    /** @param list<array{name:string,token:string,expires_at:string,max_downloads:int,downloads_used:int}> $downloads */
    public static function sendDigitalDownloads(
        string $email,
        string $customerName,
        string $orderReference,
        array $downloads,
    ): void {
        $baseUrl = self::httpsBaseUrl(self::requiredSetting('APP_BASE_URL'));

        $customerName = preg_replace('/[\x00-\x1F\x7F]/u', '', $customerName) ?? '';
        $htmlItems = [];
        $textItems = [];
        foreach ($downloads as $download) {
            if (!preg_match('/^[a-f0-9]{64}$/D', $download['token'])) {
                throw new MailDeliveryException('Digital download link could not be generated.');
            }
            $url = $baseUrl . $download['token'];
            $safeName = htmlspecialchars($download['name'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
            $safeUrl = htmlspecialchars($url, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
            $safeExpiry = htmlspecialchars($download['expires_at'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
            $htmlItems[] = '<li><a href="' . $safeUrl . '">' . $safeName . '</a>'
                . '<br>Disponible hasta ' . $safeExpiry
                . ' · ' . max(0, $download['max_downloads'] - $download['downloads_used']) . ' descargas restantes</li>';
            $textItems[] = $download['name'] . ': ' . $url
                . ' (disponible hasta ' . $download['expires_at'] . ')';
        }

        $safeName = htmlspecialchars($customerName, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $safeReference = htmlspecialchars($orderReference, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        self::sendMessage(
            $email,
            $customerName,
            'Tus archivos digitales - pedido ' . $orderReference,
            '<!doctype html><html lang="es"><body>'
                . '<p>Hola ' . $safeName . ',</p><p>Tu pago del pedido <strong>' . $safeReference
                . '</strong> fue aprobado. Ya puedes descargar tus archivos:</p><ul>'
                . implode('', $htmlItems)
                . '</ul><p>Los enlaces son personales y tienen un límite de descargas.</p>'
                . '<p>Design Lila</p></body></html>',
            'Hola ' . $customerName . ', tu pago del pedido ' . $orderReference
                . ' fue aprobado. Descarga tus archivos:' . "\n\n"
                . implode("\n", $textItems)
                . "\n\nLos enlaces son personales y tienen un límite de descargas.\nDesign Lila",
        );
    }

    public static function sendMessage(
        string $email,
        string $recipientName,
        string $subject,
        string $html,
        string $text,
    ): void {
        $host = self::requiredSetting('MAIL_HOST');
        $port = filter_var(self::requiredSetting('MAIL_PORT'), FILTER_VALIDATE_INT);
        $username = self::requiredSetting('MAIL_USERNAME');
        $password = self::requiredSetting('MAIL_PASSWORD');
        $encryption = self::requiredSetting('MAIL_ENCRYPTION');
        $fromAddress = self::requiredSetting('MAIL_FROM_ADDRESS');
        $fromName = Env::get('MAIL_FROM_NAME', 'Design Lila') ?? 'Design Lila';

        if ($port === false || $port < 1 || $port > 65535) {
            throw new MailDeliveryException('SMTP port configuration is invalid.');
        }
        if (!in_array($encryption, ['tls', 'ssl'], true)) {
            throw new MailDeliveryException('SMTP encryption must be tls or ssl.');
        }
        if (
            filter_var($email, FILTER_VALIDATE_EMAIL) === false
            || filter_var($fromAddress, FILTER_VALIDATE_EMAIL) === false
            || preg_match('/[\r\n]/', $fromName . $subject . $recipientName) === 1
        ) {
            throw new MailDeliveryException('Email delivery configuration or recipient is invalid.');
        }

        $recipientName = preg_replace('/[\x00-\x1F\x7F]/u', '', $recipientName) ?? '';
        try {
            $mailer = new PHPMailer(true);
            $mailer->isSMTP();
            $mailer->Host = $host;
            $mailer->SMTPAuth = true;
            $mailer->Username = $username;
            $mailer->Password = $password;
            $mailer->SMTPSecure = $encryption === 'ssl'
                ? PHPMailer::ENCRYPTION_SMTPS
                : PHPMailer::ENCRYPTION_STARTTLS;
            $mailer->Port = $port;
            $mailer->Timeout = 15;
            $mailer->CharSet = PHPMailer::CHARSET_UTF8;
            $mailer->setFrom($fromAddress, $fromName);
            $mailer->addAddress($email, $recipientName);
            $mailer->Subject = $subject;
            $mailer->isHTML(true);
            $mailer->Body = $html;
            $mailer->AltBody = $text;
            $mailer->send();
        } catch (PHPMailerException $exception) {
            error_log('Email delivery failed: ' . $exception->getMessage());
            throw new MailDeliveryException('SMTP delivery failed.', $exception);
        }
    }

    private static function requiredSetting(string $key): string
    {
        try {
            return Env::required($key);
        } catch (RuntimeException $exception) {
            throw new MailDeliveryException("Missing SMTP setting: {$key}.", $exception);
        }
    }

    private static function httpsBaseUrl(string $value): string
    {
        $parts = parse_url($value);
        if (
            !is_array($parts)
            || ($parts['scheme'] ?? null) !== 'https'
            || !isset($parts['host'])
            || isset($parts['user'])
            || isset($parts['pass'])
            || isset($parts['query'])
            || isset($parts['fragment'])
            || !in_array($parts['path'] ?? '', ['', '/'], true)
        ) {
            throw new MailDeliveryException('APP_BASE_URL must be an HTTPS origin without a path.');
        }

        return rtrim($value, '/') . '/api/v1/digital-downloads/';
    }
}
