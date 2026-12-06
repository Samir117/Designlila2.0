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
import { AppIcon } from '../icon/icon';
import type { IconName } from '../icon/icon';

export type InputSize = 'sm' | 'md' | 'lg';
export type InputType = 'text' | 'email' | 'password' | 'number' | 'search' | 'tel' | 'url' | 'date';

let inputIdSequence = 0;

@Component({
  selector: 'app-input',
  standalone: true,
  imports: [AppIcon],
  templateUrl: './input.html',
  styleUrl: './input.scss',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => AppInput),
      multi: true,
    },
  ],
})
export class AppInput implements ControlValueAccessor {
  readonly id = input<string | null>(null);
  readonly label = input.required<string>();
  readonly placeholder = input('');
  readonly type = input<InputType>('text');
  readonly size = input<InputSize>('md');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readOnly = input(false, { alias: 'readonly', transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly icon = input<IconName | null>(null);
  readonly error = input<string | null>(null);
  readonly helperText = input('');
  readonly autocomplete = input<string | null>(null);
  readonly inputmode = input<HTMLInputElement['inputMode'] | null>(null);
  readonly valueChange = output<string>();

  protected readonly value = signal('');
  protected readonly formDisabled = signal(false);
  private readonly generatedId = `app-input-${++inputIdSequence}`;
  protected readonly controlId = computed(() => this.id() || this.generatedId);
  protected readonly helperId = computed(() => `${this.controlId()}-helper`);
  protected readonly errorId = computed(() => `${this.controlId()}-error`);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly describedBy = computed(() => {
    const ids = [];
    if (this.helperText()) ids.push(this.helperId());
    if (this.error()) ids.push(this.errorId());
    return ids.length ? ids.join(' ') : null;
  });

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: unknown): void {
    if (value === null || value === undefined) {
      this.value.set('');
      return;
    }

    if (typeof value !== 'string' && typeof value !== 'number') {
      throw new TypeError('AppInput supports string and number values.');
    }

    this.value.set(String(value));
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

  protected onInput(event: Event): void {
    const target = event.currentTarget;
    if (!(target instanceof HTMLInputElement)) return;

    this.value.set(target.value);
    this.onChange(target.value);
    this.valueChange.emit(target.value);
  }

  protected markTouched(): void {
    this.onTouched();
  }
}
