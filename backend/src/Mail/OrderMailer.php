<?php

declare(strict_types=1);

namespace DesignLila\Mail;

use DesignLila\Config\Env;
use DesignLila\Database\Connection;
use DesignLila\Support\SmtpMailer;
use PDO;
use Throwable;

/** Correos de pedidos. Ningún método lanza errores: un fallo de correo no debe romper el pedido. */
final class OrderMailer
{
  public static function pedidoCreado(string $referencia): void
  {
    self::seguro(static function () use ($referencia): void {
      $pedido = self::buscar('referencia', $referencia);
      self::notificar($pedido, 'Recibimos tu pedido', 'Recibimos tu pedido. Te avisaremos cuando confirmemos el pago.', true);
    });
  }

  public static function pagoConfirmado(int $pagoId): void
  {
    self::seguro(static function () use ($pagoId): void {
      $query = Connection::get()->prepare('SELECT pedido_id FROM pagos WHERE id = :id');
      $query->execute(['id' => $pagoId]);
      $pedido = self::buscar('id', (int) $query->fetchColumn());
      self::notificar($pedido, 'Pago confirmado', 'Confirmamos el pago de tu pedido.', true);
    });
  }

  public static function estadoActual(int $pedidoId): ?string
  {
    try {
      return (string) self::buscar('id', $pedidoId)['estado'];
    } catch (Throwable $error) {
      error_log('OrderMailer: ' . $error->getMessage());
      return null;
    }
  }

  /** Si se indica el estado anterior, solo envía cuando el estado cambió. */
  public static function estadoCambiado(int $pedidoId, ?string $anterior = null): void
  {
    self::seguro(static function () use ($pedidoId, $anterior): void {
      $pedido = self::buscar('id', $pedidoId);
      if ($anterior === $pedido['estado']) {
        return;
      }
      $estado = ucfirst(str_replace('_', ' ', (string) $pedido['estado']));
      self::notificar($pedido, 'Tu pedido cambió de estado', "El nuevo estado de tu pedido es: {$estado}.", false);
    });
  }

  private static function seguro(callable $accion): void
  {
    try {
      $accion();
    } catch (Throwable $error) {
      error_log('OrderMailer: ' . $error->getMessage());
    }
  }

  private static function buscar(string $columna, int|string $valor): array
  {
    $columna = $columna === 'referencia' ? 'referencia' : 'id';
    $query = Connection::get()->prepare("SELECT * FROM pedidos WHERE {$columna} = :valor");
    $query->execute(['valor' => $valor]);
    $pedido = $query->fetch(PDO::FETCH_ASSOC);
    if ($pedido === false) {
      throw new \RuntimeException("Pedido no encontrado: {$valor}");
    }
    return $pedido;
  }

  private static function notificar(array $pedido, string $titulo, string $mensaje, bool $avisarAdmin): void
  {
    $e = static fn(mixed $texto): string => htmlspecialchars((string) $texto, ENT_QUOTES, 'UTF-8');
    $dinero = static fn(mixed $valor): string => '$' . number_format((float) $valor, 0, ',', '.');

    $query = Connection::get()->prepare(
      'SELECT nombre_producto, nombre_variante, atributos_variante, cantidad, subtotal FROM detalle_pedido WHERE pedido_id = :id'
    );
    $query->execute(['id' => $pedido['id']]);
    $items = $query->fetchAll(PDO::FETCH_ASSOC);
    $asunto = "{$titulo} - {$pedido['referencia']}";
    $siteOrigin = rtrim(Env::get('APP_BASE_URL', 'https://www.designlila.com') ?? 'https://www.designlila.com', '/');
    $logo = trim(Env::get('MAIL_LOGO_URL') ?? '');
    if ($logo === '') {
      $logo = $siteOrigin . '/assets/LOGO%20LILA%20EDITABLE.svg';
    }

    // Las variables de este método quedan disponibles dentro de la plantilla.
    $plantilla = static function (bool $esAdmin) use ($logo, $titulo, $mensaje, $pedido, $items, $e, $dinero): string {
      ob_start();
      try {
        require dirname(__DIR__, 2) . '/templates/email/' . ($esAdmin ? 'pedido-admin.php' : 'pedido.php');
        return (string) ob_get_contents();
      } finally {
        ob_end_clean();
      }
    };

    // Cada correo va aparte: si falla el del cliente, el del admin igual se intenta.
    self::seguro(static fn() => self::enviar(
      (string) $pedido['email_cliente'],
      (string) $pedido['nombre_cliente'],
      $asunto,
      $plantilla(false),
    ));

    if ($avisarAdmin) {
      $adminEmail = Env::get('MAIL_ADMIN_ADDRESS');
      if ($adminEmail === null || trim($adminEmail) === '') {
        error_log('OrderMailer: MAIL_ADMIN_ADDRESS is not configured.');
      } else {
        self::seguro(static fn() => self::enviar(
          $adminEmail,
          'Administración',
          "[Admin] {$asunto}",
          $plantilla(true),
        ));
      }
    }
  }

  private static function enviar(string $para, string $nombre, string $asunto, string $html): void
  {
    SmtpMailer::sendMessage(
      $para,
      $nombre,
      $asunto,
      $html,
      trim(strip_tags(str_replace(['</p>', '</tr>', '<br>'], "\n", $html))),
    );
  }
}
