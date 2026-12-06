import { ElementRef, Component, input, output, viewChild } from '@angular/core';

export interface AppFilterOption {
  label: string;
  value: string;
  disabled?: boolean;
}

@Component({
  selector: 'app-filter-chips',
  standalone: true,
  templateUrl: './app-filter-chips.component.html',
  styleUrl: './app-filter-chips.component.scss',
})
export class AppFilterChipsComponent {
  readonly options = input.required<readonly AppFilterOption[]>();
  readonly selectedValue = input<string | null>(null);
  readonly ariaLabel = input('Filtros');
  readonly selectionChange = output<string>();

  private readonly chipList = viewChild<ElementRef<HTMLDivElement>>('chipList');

  protected select(value: string): void {
    if (value !== this.selectedValue()) {
      this.selectionChange.emit(value);
    }
  }

  protected scroll(direction: -1 | 1): void {
    const element = this.chipList()?.nativeElement;
    if (element) {
      element.scrollBy({ left: direction * element.clientWidth * 0.75 });
    }
  }
}
