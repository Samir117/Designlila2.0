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
});
