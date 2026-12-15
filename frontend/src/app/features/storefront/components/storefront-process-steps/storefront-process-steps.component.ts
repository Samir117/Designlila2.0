import { Component, input } from '@angular/core';

export interface StorefrontProcessStep {
  title: string;
  description: string;
}

const DEFAULT_STEPS: StorefrontProcessStep[] = [
  {
    title: 'Eliges el producto',
    description:
      'Elige tus productos, agrégalos al carrito y finaliza tu compra enviando el comprobante de pago para confirmar tu pedido.',
  },
  {
    title: 'Personalizamos el diseño',
    description:
      'Envíanos nombres, frases, colores o tu logo. Te mandamos la propuesta y solo producimos cuando la apruebas.',
  },
  {
    title: 'Producción y entrega',
    description:
      'Armamos tu pedido a mano en el taller y lo enviamos a tu ciudad o lo entregamos en Barranquilla.',
  },
];

@Component({
  selector: 'app-storefront-process-steps',
  standalone: true,
  templateUrl: './storefront-process-steps.component.html',
  styleUrl: './storefront-process-steps.component.scss',
})
export class StorefrontProcessStepsComponent {
  readonly steps = input<readonly StorefrontProcessStep[]>(DEFAULT_STEPS);
}
