import { Component, computed, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { AppIconComponent } from '../app-icon/app-icon.component';
import type { AppIconName } from '../app-icon/app-icon.component';

export type AppInputType =
  'text' | 'email' | 'password' | 'search' | 'tel' | 'url' | 'number' | 'date';
export type AppInputIconPosition = 'start' | 'end';

@Component({
  selector: 'app-input',
  standalone: true,
  imports: [AppIconComponent],
  templateUrl: './app-input.component.html',
  styleUrl: './app-input.component.scss',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => AppInputComponent),
      multi: true,
    },
  ],
})
export class AppInputComponent implements ControlValueAccessor {
  readonly id = input.required<string>();
  readonly label = input.required<string>();
  readonly type = input<AppInputType>('text');
  readonly icon = input<AppIconName | null>(null);
  readonly iconPosition = input<AppInputIconPosition>('start');
  readonly placeholder = input('');
  readonly labelHidden = input(false);
  readonly hint = input('');
  readonly error = input<string | null>(null);
  readonly required = input(false);
  readonly disabled = input(false);
  readonly readOnly = input(false);
  readonly autocomplete = input<string | null>(null);
  readonly min = input<string | null>(null);
  readonly max = input<string | null>(null);
  readonly step = input<string | null>(null);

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

  protected handleInput(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    this.value.set(target.value);
    this.onChange(target.value);
  }

  protected markTouched(): void {
    this.onTouched();
  }
}
