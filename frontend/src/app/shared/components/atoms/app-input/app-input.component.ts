import { Component, computed, effect, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import type { AbstractControl } from '@angular/forms';
import { AppIconComponent } from '../app-icon/app-icon.component';
import type { AppIconName } from '../app-icon/app-icon.component';
import { getValidationMessage } from '../../../forms/validation-message';

export type AppInputType =
  'text' | 'email' | 'password' | 'search' | 'tel' | 'url' | 'number' | 'date';
export type AppInputIconPosition = 'start' | 'end';
export type AppInputSize = 'small' | 'medium' | 'large';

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
  readonly size = input<AppInputSize>('medium');
  readonly icon = input<AppIconName | null>(null);
  readonly iconPosition = input<AppInputIconPosition>('start');
  readonly placeholder = input('');
  readonly labelHidden = input(false);
  readonly hint = input('');
  readonly error = input<string | null>(null);
  readonly validationControl = input<AbstractControl | null>(null);
  readonly submitted = input(false);
  readonly required = input(false);
  readonly disabled = input(false);
  readonly readOnly = input(false);
  readonly autocomplete = input<string | null>(null);
  readonly min = input<string | null>(null);
  readonly max = input<string | null>(null);
  readonly step = input<string | null>(null);

  protected readonly value = signal('');
  protected readonly formDisabled = signal(false);
  private readonly validationRevision = signal(0);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly displayedError = computed(() => {
    this.validationRevision();
    const providedError = this.error();
    if (providedError) {
      return providedError;
    }

    const control = this.validationControl();
    if (!control || !control.invalid || (!control.touched && !this.submitted())) {
      return null;
    }

    return getValidationMessage(control.errors, this.label());
  });
  protected readonly messageId = computed(() =>
    this.displayedError() ? `${this.id()}-error` : `${this.id()}-hint`,
  );
  protected readonly describedBy = computed(() =>
    this.displayedError() || this.hint() ? this.messageId() : null,
  );

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    effect((onCleanup) => {
      const control = this.validationControl();
      if (!control) {
        return;
      }

      const subscription = control.events.subscribe(() => {
        this.validationRevision.update((revision) => revision + 1);
      });

      onCleanup(() => subscription.unsubscribe());
    });
  }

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
