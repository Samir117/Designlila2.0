import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppBadge } from './badge/badge';
import { AppButton } from './button/button';
import { AppCard } from './card/card';
import { AppDropdown } from './dropdown/dropdown';
import { AppIcon } from './icon/icon';
import { AppLoading } from './loading/loading';
import { AppModal } from './modal/modal';
import { AppTooltip } from './tooltip/tooltip';

@Component({
  standalone: true,
  imports: [AppCard],
  template: `
    <app-card padding="sm" variant="soft" shadow="sm">
      <p class="projected-content">Resumen</p>
    </app-card>
  `,
})
class CardHost {}

@Component({
  standalone: true,
  imports: [AppModal, AppButton],
  template: `
    <button type="button" class="open-modal" (click)="open = true">Abrir modal</button>
    <app-modal [(open)]="open" aria-label="Confirmación">
      <h2>Confirmar acción</h2>
      <app-button label="Cerrar" (clicked)="open = false" />
    </app-modal>
  `,
})
class ModalHost {
  open = false;
}

let restoreDialogMethods: (() => void) | undefined;

afterEach(() => {
  TestBed.resetTestingModule();
  restoreDialogMethods?.();
  restoreDialogMethods = undefined;
});

describe('AppButton', () => {
  it('emits clicks and disables itself while disabled or loading', async () => {
    await TestBed.configureTestingModule({ imports: [AppButton] }).compileComponents();
    const fixture = TestBed.createComponent(AppButton);
    fixture.componentRef.setInput('label', 'Guardar');
    fixture.detectChanges();

    const clicked = vi.fn();
    fixture.componentInstance.clicked.subscribe(clicked);
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

    expect(button.getAttribute('aria-label')).toBe('Guardar');
    button.click();
    expect(clicked).toHaveBeenCalledTimes(1);

    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
    button.click();
    expect(clicked).toHaveBeenCalledTimes(1);
  });
});

describe('AppBadge', () => {
  it('renders the label with the requested variant and size', async () => {
    await TestBed.configureTestingModule({ imports: [AppBadge] }).compileComponents();
    const fixture = TestBed.createComponent(AppBadge);
    fixture.componentRef.setInput('label', 'Entregado');
    fixture.componentRef.setInput('variant', 'success');
    fixture.componentRef.setInput('size', 'sm');
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.dl-badge') as HTMLElement;
    expect(badge.textContent).toContain('Entregado');
    expect(badge.classList.contains('dl-badge--success')).toBe(true);
    expect(badge.classList.contains('dl-badge--sm')).toBe(true);
  });
});

describe('AppCard', () => {
  it('projects content and applies its visual variants', async () => {
    await TestBed.configureTestingModule({ imports: [CardHost] }).compileComponents();
    const fixture = TestBed.createComponent(CardHost);
    fixture.detectChanges();

    const card = fixture.nativeElement.querySelector('app-card') as HTMLElement;
    expect(card.textContent).toContain('Resumen');
    expect(card.classList.contains('dl-card--padding-sm')).toBe(true);
    expect(card.classList.contains('dl-card--soft')).toBe(true);
    expect(card.classList.contains('dl-card--shadow-sm')).toBe(true);
  });
});

describe('AppIcon', () => {
  it('renders a Lucide SVG with an accessible name when supplied', async () => {
    await TestBed.configureTestingModule({ imports: [AppIcon] }).compileComponents();
    const fixture = TestBed.createComponent(AppIcon);
    fixture.componentRef.setInput('name', 'search');
    fixture.componentRef.setInput('label', 'Buscar');
    fixture.detectChanges();

    const svg = fixture.nativeElement.querySelector('svg') as SVGElement;
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toBe('Buscar');
  });
});

describe('AppLoading', () => {
  it('announces loading state and its message to assistive technology', async () => {
    await TestBed.configureTestingModule({ imports: [AppLoading] }).compileComponents();
    const fixture = TestBed.createComponent(AppLoading);
    fixture.componentRef.setInput('variant', 'dots');
    fixture.componentRef.setInput('message', 'Cargando productos');
    fixture.detectChanges();

    const status = fixture.nativeElement.querySelector('[role="status"]') as HTMLElement;
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.getAttribute('aria-label')).toBe('Cargando productos');
    expect(status.textContent).toContain('Cargando productos');
    expect(status.classList.contains('dl-loading--dots')).toBe(true);
  });
});

describe('AppTooltip', () => {
  it('shows on hover and links its text to the host accessibly', async () => {
    await TestBed.configureTestingModule({ imports: [AppTooltip] }).compileComponents();
    const fixture = TestBed.createComponent(AppTooltip);
    fixture.componentRef.setInput('text', 'Editar elemento');
    fixture.componentRef.setInput('position', 'right');
    fixture.detectChanges();

    const tooltip = fixture.nativeElement.querySelector('.dl-tooltip') as HTMLElement;
    const host = fixture.nativeElement as HTMLElement;
    const content = fixture.nativeElement.querySelector('[role="tooltip"]') as HTMLElement;
    expect(host.getAttribute('aria-describedby')).toBe(content.id);

    tooltip.dispatchEvent(new Event('mouseenter'));
    fixture.detectChanges();
    expect(tooltip.classList.contains('dl-tooltip--visible')).toBe(true);
    expect(content.getAttribute('aria-hidden')).toBe('false');
    expect(tooltip.classList.contains('dl-tooltip--right')).toBe(true);
  });

  it('does not expose or show the tooltip when inactive', async () => {
    await TestBed.configureTestingModule({ imports: [AppTooltip] }).compileComponents();
    const fixture = TestBed.createComponent(AppTooltip);
    fixture.componentRef.setInput('text', 'Ayuda');
    fixture.componentRef.setInput('active', false);
    fixture.detectChanges();

    const tooltip = fixture.nativeElement.querySelector('.dl-tooltip') as HTMLElement;
    tooltip.dispatchEvent(new Event('mouseenter'));
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).hasAttribute('aria-describedby')).toBe(false);
    expect(tooltip.classList.contains('dl-tooltip--visible')).toBe(false);
  });
});

describe('AppDropdown', () => {
  it('skips disabled options, emits selection, and closes on outside click', async () => {
    await TestBed.configureTestingModule({ imports: [AppDropdown] }).compileComponents();
    const fixture = TestBed.createComponent(AppDropdown);
    fixture.componentRef.setInput('options', [
      { label: 'Editar', value: 'edit', icon: 'pencil' },
      { label: 'Eliminar', value: 'delete', disabled: true },
      { label: 'Ver', value: 'view' },
    ]);
    fixture.detectChanges();

    const selectionChange = vi.fn();
    fixture.componentInstance.selectionChange.subscribe(selectionChange);
    const trigger = fixture.nativeElement.querySelector(
      '.dl-dropdown__trigger',
    ) as HTMLButtonElement;
    trigger.click();
    fixture.detectChanges();

    const options = fixture.nativeElement.querySelectorAll(
      '.dl-dropdown__option',
    ) as NodeListOf<HTMLButtonElement>;
    expect(options[1].disabled).toBe(true);
    options[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(options[2]);

    options[0].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.selected()).toBe('edit');
    expect(selectionChange).toHaveBeenCalledWith('edit');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    trigger.click();
    fixture.detectChanges();
    document.dispatchEvent(new Event('pointerdown'));
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });
});

describe('AppModal', () => {
  it('projects feature content, labels the dialog, and closes through its projected button', async () => {
    restoreDialogMethods = stubDialogMethods();
    await TestBed.configureTestingModule({ imports: [ModalHost] }).compileComponents();
    const fixture = TestBed.createComponent(ModalHost);
    fixture.detectChanges();

    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    expect(dialog.getAttribute('aria-label')).toBe('Confirmación');
    expect(dialog.textContent).toContain('Confirmar acción');

    const openButton = fixture.nativeElement.querySelector(
      '.open-modal',
    ) as HTMLButtonElement;
    openButton.click();
    fixture.detectChanges();
    expect(dialog.open).toBe(true);

    const closeButton = dialog.querySelector('app-button button') as HTMLButtonElement;
    closeButton.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.open).toBe(false);
    expect(dialog.open).toBe(false);
  });

  it('closes when the native dialog reports an Escape close', async () => {
    restoreDialogMethods = stubDialogMethods();
    await TestBed.configureTestingModule({ imports: [ModalHost] }).compileComponents();
    const fixture = TestBed.createComponent(ModalHost);
    fixture.componentInstance.open = true;
    fixture.detectChanges();

    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    dialog.dispatchEvent(new Event('close'));
    fixture.detectChanges();
    expect(fixture.componentInstance.open).toBe(false);
  });
});

function stubDialogMethods(): () => void {
  const prototype = HTMLDialogElement.prototype;
  const originalShowModal = Object.getOwnPropertyDescriptor(prototype, 'showModal');
  const originalClose = Object.getOwnPropertyDescriptor(prototype, 'close');

  Object.defineProperty(prototype, 'showModal', {
    configurable: true,
    value: function (this: HTMLDialogElement): void {
      this.setAttribute('open', '');
    },
  });
  Object.defineProperty(prototype, 'close', {
    configurable: true,
    value: function (this: HTMLDialogElement): void {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    },
  });

  return () => {
    restoreDescriptor(prototype, 'showModal', originalShowModal);
    restoreDescriptor(prototype, 'close', originalClose);
  };
}

function restoreDescriptor(
  target: object,
  property: string,
  descriptor: PropertyDescriptor | undefined,
): void {
  if (descriptor) {
    Object.defineProperty(target, property, descriptor);
  } else {
    Reflect.deleteProperty(target, property);
  }
}
