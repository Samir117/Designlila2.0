import { Component, signal } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { AppFormFieldErrorComponent } from './app-form-field-error.component';

@Component({
  standalone: true,
  imports: [AppFormFieldErrorComponent],
  template: `
    <app-form-field-error
      id="email-error"
      [control]="email"
      label="Correo electrónico"
      [submitted]="submitted()"
    />
  `,
})
class FormFieldErrorHostComponent {
  readonly email = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email],
  });
  readonly submitted = signal(false);
}

describe('AppFormFieldErrorComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppFormFieldErrorComponent, FormFieldErrorHostComponent],
    }).compileComponents();
  });

  it('does not show an error until the control is touched or submitted', () => {
    const fixture = TestBed.createComponent(FormFieldErrorHostComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();

    fixture.componentInstance.email.markAsTouched();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Correo electrónico es obligatorio.',
    );
  });

  it('shows the corresponding validation message after submission', () => {
    const fixture = TestBed.createComponent(FormFieldErrorHostComponent);
    fixture.detectChanges();

    fixture.componentInstance.email.setValue('correo-invalido');
    fixture.componentInstance.submitted.set(true);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Ingresa un correo electrónico válido.',
    );
  });
});
