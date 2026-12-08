import { Component, computed, effect, input, signal } from '@angular/core';
import type { AbstractControl } from '@angular/forms';
import { getValidationMessage } from '../../../forms/validation-message';

@Component({
  selector: 'app-form-field-error',
  standalone: true,
  templateUrl: './app-form-field-error.component.html',
  styleUrl: './app-form-field-error.component.scss',
})
export class AppFormFieldErrorComponent {
  readonly id = input.required<string>();
  readonly control = input.required<AbstractControl>();
  readonly label = input.required<string>();
  readonly submitted = input(false);

  private readonly controlRevision = signal(0);

  protected readonly message = computed(() => {
    this.controlRevision();
    const control = this.control();

    if (!control.invalid || (!control.touched && !this.submitted())) {
      return null;
    }

    return getValidationMessage(control.errors, this.label());
  });

  constructor() {
    effect((onCleanup) => {
      const subscription = this.control().events.subscribe(() => {
        this.controlRevision.update((revision) => revision + 1);
      });

      onCleanup(() => subscription.unsubscribe());
    });
  }
}
