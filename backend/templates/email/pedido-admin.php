<?php

/**
 * Plantilla del correo que recibe el administrador.
 *
 * @var string $titulo
 * @var array $pedido
 * @var array $items
 * @var \Closure $e
 * @var \Closure $dinero
 */
$datos = [
  'Nombre' => $pedido['nombre_cliente'],
  'Correo' => $pedido['email_cliente'],
  'Teléfono' => $pedido['telefono_cliente'],
];
$entrega = (int) $pedido['requiere_envio'] === 1 ? [
  'Recibe' => $pedido['nombre_receptor_envio'] ?: $pedido['nombre_cliente'],
  'Dirección' => $pedido['direccion_envio'],
  'Complemento de dirección' => $pedido['complemento_envio'],
  'Ciudad' => $pedido['ciudad_envio'],
  'Departamento' => $pedido['departamento_envio'],
  'País' => $pedido['pais_envio'],
] : [];
$secciones = ['Datos del comprador' => $datos, 'Datos de entrega' => $entrega];
?>
<!doctype html>
<html lang="es">

<body style="margin:0;padding:24px;font-family:Arial,sans-serif;color:#222222;">
  <h1 style="font-size:20px;color:#7b3294;"><?= $e($titulo) === 'Recibimos tu pedido' ? 'Nuevo pedido' : $e($titulo) ?></h1>
  <p>Pedido <strong><?= $e($pedido['referencia']) ?></strong> · <?= $e($pedido['created_at']) ?><br>
    Estado: <?= $e(str_replace('_', ' ', (string) $pedido['estado'])) ?></p>

  <?php foreach ($secciones as $encabezado => $campos): ?>
    <?php if (array_filter($campos)): ?>
      <h2 style="font-size:16px;"><?= $e($encabezado) ?></h2>
      <p>
        <?php foreach (array_filter($campos) as $campo => $valor): ?>
          <strong><?= $e($campo) ?>:</strong> <?= $e($valor) ?><br>
        <?php endforeach; ?>
      </p>
    <?php endif; ?>
  <?php endforeach; ?>

  <?php if (!empty($pedido['observaciones'])): ?>
    <p><strong>Observaciones:</strong> <?= $e($pedido['observaciones']) ?></p>
  <?php endif; ?>

  <h2 style="font-size:16px;">Productos</h2>
  <ul>
    <?php foreach ($items as $item): ?>
      <li><?= $e($item['cantidad']) ?> × <?= $e($item['nombre_producto']) ?>: <?= $dinero($item['subtotal']) ?></li>
    <?php endforeach; ?>
  </ul>
  <p>
    Subtotal: <?= $dinero($pedido['subtotal']) ?><br>
    <?php if ((float) $pedido['descuento'] > 0): ?>
      Descuento: -<?= $dinero($pedido['descuento']) ?><br>
    <?php endif; ?>
    <?php if ((int) $pedido['requiere_envio'] === 1): ?>
      Domicilio: <?= (int) $pedido['envio_por_cotizar'] === 1 ? 'Por cotizar' : $dinero($pedido['costo_envio']) ?><br>
    <?php endif; ?>
    <strong>Total: <?= $dinero($pedido['total']) ?></strong>
  </p>
</body>

</html>