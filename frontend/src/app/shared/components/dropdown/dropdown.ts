import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  HostListener,
  input,
  model,
  output,
  QueryList,
  signal,
  ViewChild,
  ViewChildren,
} from '@angular/core';
import { AppIcon } from '../icon/icon';
import type { IconName } from '../icon/icon';

export type DropdownValue = string | number;

export interface DropdownOption {
  label: string;
  value: DropdownValue;
  icon?: IconName;
  disabled?: boolean;
}

let dropdownIdSequence = 0;

@Component({
  selector: 'app-dropdown',
  standalone: true,
  imports: [AppIcon],
  templateUrl: './dropdown.html',
  styleUrl: './dropdown.scss',
})
export class AppDropdown {
  readonly options = input.required<readonly DropdownOption[]>();
  readonly placeholder = input('Seleccionar');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly selected = model<DropdownValue | null>(null);
  readonly selectionChange = output<DropdownValue>();

  protected readonly open = signal(false);
  private readonly dropdownId = `app-dropdown-${++dropdownIdSequence}`;
  protected readonly menuId = `${this.dropdownId}-menu`;
  protected readonly selectedOption = computed(
    () => this.options().find((option) => option.value === this.selected()) ?? null,
  );
  protected readonly triggerLabel = computed(
    () => this.selectedOption()?.label ?? this.placeholder(),
  );

  @ViewChild('trigger') private trigger?: ElementRef<HTMLButtonElement>;
  @ViewChildren('optionButton') private optionButtons?: QueryList<ElementRef<HTMLButtonElement>>;

  @HostListener('document:pointerdown', ['$event'])
  closeWhenClickedOutside(event: PointerEvent): void {
    const target = event.target;
    if (this.open() && (!(target instanceof Node) || !this.host.nativeElement.contains(target))) {
      this.open.set(false);
    }
  }

  constructor(private readonly host: ElementRef<HTMLElement>) {}

  protected toggle(): void {
    if (this.disabled()) return;
    this.open.update((isOpen) => !isOpen);
  }

  protected selectOption(option: DropdownOption): void {
    if (option.disabled) return;

    this.selected.set(option.value);
    this.selectionChange.emit(option.value);
    this.open.set(false);
    this.trigger?.nativeElement.focus();
  }

  protected closeAndFocusTrigger(): void {
    this.open.set(false);
    this.trigger?.nativeElement.focus();
  }

  protected onOptionKeydown(event: KeyboardEvent, index: number): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeAndFocusTrigger();
      return;
    }

    const options = this.options();
    let targetIndex = index;
    if (event.key === 'ArrowDown') {
      targetIndex = this.findEnabledOption(index, 1);
    } else if (event.key === 'ArrowUp') {
      targetIndex = this.findEnabledOption(index, -1);
    } else if (event.key === 'Home') {
      targetIndex = this.findEnabledOption(-1, 1);
    } else if (event.key === 'End') {
      targetIndex = this.findEnabledOption(options.length, -1);
    } else {
      return;
    }

    event.preventDefault();
    if (targetIndex >= 0) {
      this.optionButtons?.get(targetIndex)?.nativeElement.focus();
    }
  }

  private findEnabledOption(start: number, step: 1 | -1): number {
    const options = this.options();
    for (let index = start + step; index >= 0 && index < options.length; index += step) {
      if (!options[index].disabled) return index;
    }
    return start >= 0 && start < options.length && !options[start].disabled ? start : -1;
  }
}
