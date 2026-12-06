import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  signal,
} from '@angular/core';

export type TooltipPosition = 'top' | 'bottom' | 'left' | 'right';

let tooltipIdSequence = 0;

@Component({
  selector: 'app-tooltip',
  standalone: true,
  templateUrl: './tooltip.html',
  styleUrl: './tooltip.scss',
  host: {
    '[attr.aria-describedby]': 'active() ? tooltipId : null',
  },
})
export class AppTooltip {
  readonly text = input.required<string>();
  readonly position = input<TooltipPosition>('top');
  readonly active = input(true, { transform: booleanAttribute });

  protected readonly hovered = signal(false);
  protected readonly focused = signal(false);
  private readonly host = inject(ElementRef<HTMLElement>);
  protected readonly visible = computed(() => this.active() && (this.hovered() || this.focused()));
  protected readonly tooltipId = `app-tooltip-${++tooltipIdSequence}`;

  protected onFocusOut(event: FocusEvent): void {
    const nextTarget = event.relatedTarget;
    if (!(nextTarget instanceof Node) || !this.host.nativeElement.contains(nextTarget)) {
      this.focused.set(false);
    }
  }

  protected hide(): void {
    this.hovered.set(false);
    this.focused.set(false);
  }
}
