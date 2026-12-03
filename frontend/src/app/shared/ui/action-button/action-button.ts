import { Directive, input } from '@angular/core';

export type ActionButtonVariant = 'primary' | 'outline' | 'soft';
export type ActionButtonSize = 'sm' | 'md' | 'lg';

@Directive({
  selector: 'button[appActionButton], a[appActionButton]',
  standalone: true,
  host: {
    class: 'dl-button',
    '[class.dl-button--primary]': "variant() === 'primary'",
    '[class.dl-button--outline]': "variant() === 'outline'",
    '[class.dl-button--soft]': "variant() === 'soft'",
    '[class.dl-button--sm]': "size() === 'sm'",
    '[class.dl-button--md]': "size() === 'md'",
    '[class.dl-button--lg]': "size() === 'lg'",
    '[attr.aria-busy]': "busy() ? 'true' : null",
  },
})
export class ActionButton {
  readonly variant = input<ActionButtonVariant>('primary');
  readonly size = input<ActionButtonSize>('md');
  readonly busy = input(false);
}
