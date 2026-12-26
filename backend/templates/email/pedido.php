<?php

/**
 * Plantilla de los correos de pedido.
 * Variables: $logo, $titulo, $mensaje, $pedido, $items, $esAdmin, $e, $dinero
 */
?>
<?php
/**
 * Plantilla de los correos de pedido.
 *
 * @var string $logo
 * @var string $titulo
 * @var string $mensaje
 * @var array $pedido
 * @var array $items
 * @var bool $esAdmin
 * @var \Closure $e
 * @var \Closure $dinero
 */
?>
<!doctype html>
<html lang="es">

<body style="margin:0;padding:24px 12px;background:#f5d9ff;font-family:Arial,sans-serif;color:#2b1a33;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
    style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;">
    <tr>
      <td align="center" style="padding:24px;">
        <img src="<?= $e($logo) ?>" alt="Design Lila" width="140" style="display:block;border:0;">
      </td>
    </tr>
    <tr>
      <td style="padding:0 24px 24px;">
        <h1 style="font-size:22px;color:#7b3294;"><?= $e($titulo) ?></h1>
        <?php if ($esAdmin): ?>
          <p>
            Cliente: <?= $e($pedido['nombre_cliente']) ?><br>
            Correo: <?= $e($pedido['email_cliente']) ?><br>
            Teléfono: <?= $e($pedido['telefono_cliente']) ?>
          </p>
        <?php else: ?>
          <p>Hola <?= $e($pedido['nombre_cliente']) ?>,</p>
          <p><?= $e($mensaje) ?></p>
        <?php endif; ?>
        <p>Pedido: <strong><?= $e($pedido['referencia']) ?></strong></p>

        <table role="presentation" width="100%" cellpadding="8" cellspacing="0">
          <?php foreach ($items as $item): ?>
            <tr>
              <td style="border-bottom:1px solid #eeeeee;">
                <?= $e($item['cantidad']) ?> × <?= $e($item['nombre_producto']) ?>
                <?= $e($item['nombre_variante'] ?? '') ?>
              </td>
              <td align="right" style="border-bottom:1px solid #eeeeee;"><?= $dinero($item['subtotal']) ?></td>
            </tr>
          <?php endforeach; ?>
          <tr>
            <td><strong>Total</strong></td>
            <td align="right"><strong><?= $dinero($pedido['total']) ?></strong></td>
          </tr>
        </table>
        <?php if ((int) $pedido['envio_por_cotizar'] === 1): ?>
          <p>El costo de envío está por cotizar.</p>
        <?php endif; ?>
      </td>
    </tr>
  </table>
</body>

</html>