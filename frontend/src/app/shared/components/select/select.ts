import {
  booleanAttribute,
  Component,
  computed,
  forwardRef,
  input,
  output,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export type SelectValue = string | number;
export type SelectControlValue = SelectValue | SelectValue[] | null;

export interface SelectOption {
  label: string;
  value: SelectValue;
  disabled?: boolean;
}

let selectIdSequence = 0;

@Component({
  selector: 'app-select',
  standalone: true,
  templateUrl: './select.html',
  styleUrl: './select.scss',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => AppSelect),
      multi: true,
    },
  ],
})
export class AppSelect implements ControlValueAccessor {
  readonly id = input<string | null>(null);
  readonly label = input.required<string>();
  readonly placeholder = input('Selecciona una opción');
  readonly options = input.required<readonly SelectOption[]>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly searchable = input(false, { transform: booleanAttribute });
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly error = input<string | null>(null);
  readonly valueChange = output<SelectControlValue>();

  protected readonly value = signal<SelectControlValue>(null);
  protected readonly searchQuery = signal('');
  protected readonly formDisabled = signal(false);
  private readonly generatedId = `app-select-${++selectIdSequence}`;
  protected readonly controlId = computed(() => this.id() || this.generatedId);
  protected readonly errorId = computed(() => `${this.controlId()}-error`);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly filteredOptions = computed(() => {
    const query = this.searchQuery().trim().toLocaleLowerCase();
    if (!this.searchable() || !query) return this.options();

    return this.options().filter((option) =>
      option.label.toLocaleLowerCase().includes(query),
    );
  });

  private onChange: (value: SelectControlValue) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: unknown): void {
    if (value === null || value === undefined) {
      this.value.set(null);
      return;
    }

    if (Array.isArray(value)) {
      if (!value.every((item) => typeof item === 'string' || typeof item === 'number')) {
        throw new TypeError('AppSelect values must be strings or numbers.');
      }
      this.value.set(value);
      return;
    }

    if (typeof value !== 'string' && typeof value !== 'number') {
      throw new TypeError('AppSelect values must be strings or numbers.');
    }

    this.value.set(value);
  }

  registerOnChange(fn: (value: SelectControlValue) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }

  protected optionKey(value: SelectValue): string {
    return `${typeof value}:${value}`;
  }

  protected isSelected(optionValue: SelectValue): boolean {
    const currentValue = this.value();
    return Array.isArray(currentValue)
      ? currentValue.includes(optionValue)
      : currentValue === optionValue;
  }

  protected onSelectChange(event: Event): void {
    const target = event.currentTarget;
    if (!(target instanceof HTMLSelectElement)) return;

    const nextValue = this.multiple()
      ? this.selectedValues(target)
      : this.decodeOptionKey(target.value);

    this.value.set(nextValue);
    this.onChange(nextValue);
    this.valueChange.emit(nextValue);
  }

  protected onSearchInput(event: Event): void {
    const target = event.currentTarget;
    if (target instanceof HTMLInputElement) {
      this.searchQuery.set(target.value);
    }
  }

  protected markTouched(): void {
    this.onTouched();
  }

  private selectedValues(select: HTMLSelectElement): SelectValue[] {
    const visibleKeys = new Set(this.filteredOptions().map((option) => this.optionKey(option.value)));
    const selectedKeys = Array.from(select.selectedOptions, (option) => option.value);
    const previous = this.value();
    const retainedValues = Array.isArray(previous)
      ? previous.filter((value) => !visibleKeys.has(this.optionKey(value)))
      : [];
    const selectedValues = selectedKeys
      .map((key) => this.decodeOptionKey(key))
      .filter((value): value is SelectValue => value !== null);

    return [...new Set([...retainedValues, ...selectedValues])];
  }

  private decodeOptionKey(key: string): SelectValue | null {
    return this.options().find((option) => this.optionKey(option.value) === key)?.value ?? null;
  }
}
