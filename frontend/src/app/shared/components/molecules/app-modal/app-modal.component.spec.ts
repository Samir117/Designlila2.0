import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, vi } from 'vitest';
import { AppAlertService } from '../../../services/app-alert.service';
import { AppModalComponent } from './app-modal.component';

let originalShowModal: PropertyDescriptor | undefined;
let originalClose: PropertyDescriptor | undefined;

@Component({
  standalone: true,
  imports: [AppModalComponent],
  template: `
    <app-modal
      [open]="isOpen()"
      title="Registrar pedido"
      [size]="size"
      [hasUnsavedChanges]="hasUnsavedChanges()"
      (close)="handleClose()"
    >
      <p>Contenido del formulario</p>
    </app-modal>
  `,
})
class ModalHostComponent {
  readonly isOpen = signal(false);
  readonly hasUnsavedChanges = signal(false);
  size = 'large' as const;
  wasClosed = false;

  handleClose(): void {
    this.wasClosed = true;
  }
}

describe('AppModalComponent', () => {
  beforeEach(async () => {
    originalShowModal = Object.getOwnPropertyDescriptor(
      HTMLDialogElement.prototype,
      'showModal',
    );
    originalClose = Object.getOwnPropertyDescriptor(
      HTMLDialogElement.prototype,
      'close',
    );
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.setAttribute('open', '');
      },
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.removeAttribute('open');
      },
    });

    await TestBed.configureTestingModule({
      imports: [AppModalComponent, ModalHostComponent],
    }).compileComponents();
  });

  afterEach(() => {
    if (originalShowModal) {
      Object.defineProperty(
        HTMLDialogElement.prototype,
        'showModal',
        originalShowModal,
      );
    } else {
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
    }

    if (originalClose) {
      Object.defineProperty(
        HTMLDialogElement.prototype,
        'close',
        originalClose,
      );
    } else {
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
    }
  });

  it('exposes its title, selected size, and projected content', () => {
    const fixture = TestBed.createComponent(ModalHostComponent);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const dialog = host.querySelector('dialog');

    expect(dialog?.getAttribute('aria-label')).toBe('Registrar pedido');
    expect(dialog?.classList.contains('app-modal--large')).toBe(true);
    expect(host.textContent).toContain('Contenido del formulario');
  });

  it('emits a close request from its close button', () => {
    const fixture = TestBed.createComponent(ModalHostComponent);
    fixture.detectChanges();

    const closeButton = fixture.nativeElement.querySelector(
      '.app-modal__close',
    ) as HTMLButtonElement;
    closeButton.click();

    expect(fixture.componentInstance.wasClosed).toBe(true);
  });

  it('asks before closing when there are unsaved changes', async () => {
    const fixture = TestBed.createComponent(ModalHostComponent);
    fixture.componentInstance.isOpen.set(true);
    fixture.componentInstance.hasUnsavedChanges.set(true);
    fixture.detectChanges();

    const confirm = vi
      .spyOn(TestBed.inject(AppAlertService), 'confirm')
      .mockResolvedValue(false);
    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    dialog.click();
    await fixture.whenStable();

    expect(confirm).toHaveBeenCalledWith(
      'Tienes cambios sin guardar. Si sales ahora, se perderán.',
    );
    expect(fixture.componentInstance.wasClosed).toBe(false);

    confirm.mockResolvedValue(true);
    dialog.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.wasClosed).toBe(true);
    confirm.mockRestore();
  });

  it('opens and closes the native dialog when its input changes', async () => {
    const fixture = TestBed.createComponent(ModalHostComponent);
    fixture.componentInstance.isOpen.set(true);
    fixture.detectChanges();
    await fixture.whenStable();

    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    expect(dialog.open).toBe(true);

    fixture.componentInstance.isOpen.set(false);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(dialog.open).toBe(false);
  });
});
