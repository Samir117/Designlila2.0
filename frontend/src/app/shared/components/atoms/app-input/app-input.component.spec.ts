import { FormControl, Validators } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { AppInputComponent } from './app-input.component';

describe('AppInputComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppInputComponent],
    }).compileComponents();
  });

  it('implements the value-accessor contract', () => {
    const fixture = TestBed.createComponent(AppInputComponent);
    fixture.componentRef.setInput('id', 'customer-name');
    fixture.componentRef.setInput('label', 'Nombre');
    fixture.componentInstance.writeValue('Laura');
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const input = host.querySelector<HTMLInputElement>('input');
    if (!input) {
      throw new Error('The input control was not rendered.');
    }

    expect(input.value).toBe('Laura');

    let changedValue = '';
    fixture.componentInstance.registerOnChange((value) => {
      changedValue = value;
    });
    input.value = 'Laura Gómez';
    input.dispatchEvent(new Event('input'));

    expect(changedValue).toBe('Laura Gómez');
  });

  it('reflects the disabled state supplied by Angular Forms', () => {
    const fixture = TestBed.createComponent(AppInputComponent);
    fixture.componentRef.setInput('id', 'delivery-date');
    fixture.componentRef.setInput('label', 'Fecha');
    fixture.componentRef.setInput('type', 'date');
    fixture.componentInstance.setDisabledState(true);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const input = host.querySelector<HTMLInputElement>('input');
    expect(input?.disabled).toBe(true);
    expect(input?.type).toBe('date');
  });

  it('applies the selected size and defaults to medium', () => {
    const fixture = TestBed.createComponent(AppInputComponent);
    fixture.componentRef.setInput('id', 'search');
    fixture.componentRef.setInput('label', 'Buscar');
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement | null;
    if (!input) {
      throw new Error('The input control was not rendered.');
    }

    expect(input.classList.contains('app-field__control--medium')).toBe(true);

    for (const size of ['small', 'medium', 'large'] as const) {
      fixture.componentRef.setInput('size', size);
      fixture.detectChanges();

      expect(input.classList.contains(`app-field__control--${size}`)).toBe(true);
    }
  });

  it('renders an optional icon and preserves an accessible hidden label', () => {
    const fixture = TestBed.createComponent(AppInputComponent);
    fixture.componentRef.setInput('id', 'order-search');
    fixture.componentRef.setInput('label', 'Buscar pedidos');
    fixture.componentRef.setInput('labelHidden', true);
    fixture.componentRef.setInput('icon', 'search');
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const label = host.querySelector<HTMLLabelElement>('label');

    expect(label?.htmlFor).toBe('order-search');
    expect(label?.textContent).toContain('Buscar pedidos');
    expect(label?.classList.contains('app-field__label--visually-hidden')).toBe(true);
    expect(host.querySelector('.app-field__control-wrap--icon-start app-icon')).not.toBeNull();
    expect(host.querySelector('.app-field__icon')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('places an optional icon at the end of the field when requested', () => {
    const fixture = TestBed.createComponent(AppInputComponent);
    fixture.componentRef.setInput('id', 'email');
    fixture.componentRef.setInput('label', 'Correo electrónico');
    fixture.componentRef.setInput('icon', 'mail');
    fixture.componentRef.setInput('iconPosition', 'end');
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.app-field__control-wrap--icon-end app-icon')).not.toBeNull();
    expect(host.querySelector('.app-field__icon--end')).not.toBeNull();
  });

  it('shows validation feedback and links it to the native input', () => {
    const control = new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    });
    const fixture = TestBed.createComponent(AppInputComponent);
    fixture.componentRef.setInput('id', 'customer-name');
    fixture.componentRef.setInput('label', 'Nombre');
    fixture.componentRef.setInput('required', true);
    fixture.componentRef.setInput('validationControl', control);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const input = host.querySelector<HTMLInputElement>('input');

    expect(input?.getAttribute('aria-invalid')).toBeNull();

    control.markAsTouched();
    fixture.detectChanges();

    expect(input?.getAttribute('aria-invalid')).toBe('true');
    expect(input?.getAttribute('aria-describedby')).toBe('customer-name-error');
    expect(host.querySelector('.app-field__message')?.textContent?.trim()).toBe(
      'Nombre es obligatorio.',
    );
  });
});
