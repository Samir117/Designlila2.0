import { TestBed } from '@angular/core/testing';
import { AppBadgeComponent } from './atoms/app-badge/app-badge.component';
import { AppButtonComponent } from './atoms/app-button/app-button.component';
import { AppSelectComponent } from './atoms/app-select/app-select.component';
import { AppTextareaComponent } from './atoms/app-textarea/app-textarea.component';
import { AppFilterChipsComponent } from './molecules/app-filter-chips/app-filter-chips.component';

describe('shared controls', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        AppBadgeComponent,
        AppButtonComponent,
        AppFilterChipsComponent,
        AppSelectComponent,
        AppTextareaComponent,
      ],
    }).compileComponents();
  });

  it('disables a button while loading', () => {
    const fixture = TestBed.createComponent(AppButtonComponent);
    fixture.componentRef.setInput('label', 'Guardar');
    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();

    const button = (fixture.nativeElement as HTMLElement).querySelector('button');
    expect(button?.disabled).toBe(true);
    expect(button?.getAttribute('aria-busy')).toBe('true');
  });

  it('loads a Lucide icon by name in a button', () => {
    const fixture = TestBed.createComponent(AppButtonComponent);
    fixture.componentRef.setInput('label', 'Añadir producto');
    fixture.componentRef.setInput('icon', 'plus');
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const image = host.querySelector<HTMLImageElement>(
      'app-icon .app-icon__preload',
    );
    expect(image?.getAttribute('src')).toContain('/icons/plus.svg');
    image?.dispatchEvent(new Event('load'));
    fixture.detectChanges();

    expect(
      host.querySelector('app-icon .app-icon__mask'),
    ).not.toBeNull();
  });

  it('applies the palette item color variant to a badge', () => {
    const fixture = TestBed.createComponent(AppBadgeComponent);
    fixture.componentRef.setInput('label', 'Disponible');
    fixture.componentRef.setInput('variant', 'item');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.app-badge--item')).not.toBeNull();
  });

  it('writes and reads textarea values through its value accessor', () => {
    const fixture = TestBed.createComponent(AppTextareaComponent);
    fixture.componentRef.setInput('id', 'notes');
    fixture.componentRef.setInput('label', 'Notas');
    fixture.componentInstance.writeValue('Texto de prueba');
    fixture.detectChanges();

    const textarea = (fixture.nativeElement as HTMLElement).querySelector('textarea');
    expect(textarea?.value).toBe('Texto de prueba');
  });

  it('selects a configured option by its string value', () => {
    const fixture = TestBed.createComponent(AppSelectComponent);
    fixture.componentRef.setInput('id', 'cover-color');
    fixture.componentRef.setInput('label', 'Color de portada');
    fixture.componentRef.setInput('labelHidden', true);
    fixture.componentRef.setInput('options', [
      { label: 'Lila pastel', value: 'lila' },
      { label: 'Morado', value: 'morado' },
    ]);
    fixture.componentInstance.writeValue('morado');
    fixture.detectChanges();

    const select = (fixture.nativeElement as HTMLElement).querySelector('select');
    expect(select?.value).toBe('morado');
    expect(
      (fixture.nativeElement as HTMLElement).querySelector(
        '.app-field__label--visually-hidden',
      )?.textContent,
    ).toContain('Color de portada');
    expect(
      (fixture.nativeElement as HTMLElement).querySelector(
        '.app-field__select-icon app-icon .app-icon__preload',
      ),
    ).not.toBeNull();
  });

  it('emits the selected filter value', () => {
    const fixture = TestBed.createComponent(AppFilterChipsComponent);
    fixture.componentRef.setInput('options', [
      { label: 'Todas', value: 'all' },
      { label: 'Agendas', value: 'agendas' },
    ]);
    fixture.componentRef.setInput('selectedValue', 'all');
    fixture.detectChanges();

    let selectedValue: string | undefined;
    fixture.componentInstance.selectionChange.subscribe((value) => {
      selectedValue = value;
    });

    const host = fixture.nativeElement as HTMLElement;
    const agendaChip = host.querySelector<HTMLButtonElement>(
      '.filter-chips__chip[aria-pressed="false"]',
    );
    if (!agendaChip) {
      throw new Error('The unselected filter was not rendered.');
    }
    agendaChip.click();

    expect(selectedValue).toBe('agendas');
  });
});
