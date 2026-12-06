import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { afterEach, describe, expect, it } from 'vitest';
import { AppInput } from './input/input';
import { AppSelect } from './select/select';
import type { SelectControlValue, SelectOption } from './select/select';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, AppInput],
  template: `
    <form [formGroup]="form">
      <app-input
        label="Correo electrónico"
        type="email"
        formControlName="email"
        [required]="true"
        helperText="Usa tu correo de acceso."
        [error]="error"
      />
    </form>
  `,
})
class InputFormHost {
  readonly form = new FormGroup({
    email: new FormControl('', { nonNullable: true }),
  });
  error = '';
}

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, AppSelect],
  template: `
    <form [formGroup]="form">
      <app-select
        label="Categoría"
        formControlName="category"
        [options]="options"
        [searchable]="true"
        [multiple]="multiple"
        [error]="error"
      />
    </form>
  `,
})
class SelectFormHost {
  readonly options: readonly SelectOption[] = [
    { label: 'Decoración', value: 'decor' },
    { label: 'Papelería', value: 'paper' },
    { label: 'Digital', value: 'digital', disabled: true },
  ];
  readonly category = new FormControl<SelectControlValue>(null);
  readonly form = new FormGroup({ category: this.category });
  multiple = false;
  error = '';
}

afterEach(() => TestBed.resetTestingModule());

describe('AppInput', () => {
  let fixture: ComponentFixture<InputFormHost>;

  it('integrates with reactive forms and exposes its validation accessibly', async () => {
    await TestBed.configureTestingModule({ imports: [InputFormHost] }).compileComponents();
    fixture = TestBed.createComponent(InputFormHost);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(input.labels?.[0]?.textContent).toContain('Correo electrónico');
    expect(input.required).toBe(true);

    fixture.componentInstance.form.controls.email.setValue('persona@example.com');
    fixture.detectChanges();
    expect(input.value).toBe('persona@example.com');

    input.value = 'nueva@example.com';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(fixture.componentInstance.form.controls.email.value).toBe('nueva@example.com');

    input.dispatchEvent(new Event('blur'));
    expect(fixture.componentInstance.form.controls.email.touched).toBe(true);

    fixture.componentInstance.error = 'Correo inválido';
    fixture.detectChanges();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toContain('error');
    expect(fixture.nativeElement.textContent).toContain('Correo inválido');

    fixture.componentInstance.form.controls.email.disable();
    fixture.detectChanges();
    expect(input.disabled).toBe(true);
  });
});

describe('AppSelect', () => {
  let fixture: ComponentFixture<SelectFormHost>;

  it('filters options, updates its form control, and reports errors and disabled state', async () => {
    await TestBed.configureTestingModule({ imports: [SelectFormHost] }).compileComponents();
    fixture = TestBed.createComponent(SelectFormHost);
    fixture.detectChanges();

    const search = fixture.nativeElement.querySelector(
      'input[type="search"]',
    ) as HTMLInputElement;
    const select = fixture.nativeElement.querySelector('select') as HTMLSelectElement;
    search.value = 'deco';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(select.options.length).toBe(2);
    expect(select.options[1].textContent).toContain('Decoración');

    search.value = '';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    select.value = 'string:decor';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    expect(fixture.componentInstance.category.value).toBe('decor');

    select.dispatchEvent(new Event('blur'));
    expect(fixture.componentInstance.category.touched).toBe(true);

    fixture.componentInstance.error = 'Elige una categoría';
    fixture.detectChanges();
    expect(select.getAttribute('aria-invalid')).toBe('true');
    expect(fixture.nativeElement.textContent).toContain('Elige una categoría');

    fixture.componentInstance.category.disable();
    fixture.detectChanges();
    expect(select.disabled).toBe(true);
    expect(search.disabled).toBe(true);
  });

  it('returns all selected values in multiple mode', async () => {
    await TestBed.configureTestingModule({ imports: [SelectFormHost] }).compileComponents();
    fixture = TestBed.createComponent(SelectFormHost);
    fixture.componentInstance.multiple = true;
    fixture.detectChanges();

    const select = fixture.nativeElement.querySelector('select') as HTMLSelectElement;
    select.options[0].selected = true;
    select.options[1].selected = true;
    select.dispatchEvent(new Event('change', { bubbles: true }));

    expect(fixture.componentInstance.category.value).toEqual(['decor', 'paper']);
  });
});
