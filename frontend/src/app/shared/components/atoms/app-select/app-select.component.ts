import { Component, computed, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { AppIconComponent } from '../app-icon/app-icon.component';

export interface AppSelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}

@Component({
  selector: 'app-select',
  standalone: true,
  imports: [AppIconComponent],
  templateUrl: './app-select.component.html',
  styleUrl: './app-select.component.scss',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => AppSelectComponent),
      multi: true,
    },
  ],
})
export class AppSelectComponent implements ControlValueAccessor {
  readonly id = input.required<string>();
  readonly label = input.required<string>();
  readonly options = input.required<readonly AppSelectOption[]>();
  readonly placeholder = input('Selecciona una opción');
  readonly labelHidden = input(false);
  readonly hint = input('');
  readonly error = input<string | null>(null);
  readonly required = input(false);
  readonly disabled = input(false);

  protected readonly value = signal('');
  protected readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly messageId = computed(() =>
    this.error() ? `${this.id()}-error` : `${this.id()}-hint`,
  );
  protected readonly describedBy = computed(() =>
    this.error() || this.hint() ? this.messageId() : null,
  );

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: unknown): void {
    this.value.set(typeof value === 'string' ? value : value == null ? '' : String(value));
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }

  protected handleChange(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement)) {
      return;
    }

    this.value.set(target.value);
    this.onChange(target.value);
  }

  protected markTouched(): void {
    this.onTouched();
  }
}
