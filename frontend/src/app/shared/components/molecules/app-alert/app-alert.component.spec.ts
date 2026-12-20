import { TestBed } from '@angular/core/testing';
import { afterEach, vi } from 'vitest';
import { AppAlertComponent } from './app-alert.component';
import { AppAlertService } from '../../../services/app-alert.service';

let originalShowModal: PropertyDescriptor | undefined;
let originalClose: PropertyDescriptor | undefined;

describe('AppAlertComponent', () => {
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
      imports: [AppAlertComponent],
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

  it('keeps the edit modal open when the user chooses to continue editing', async () => {
    const fixture = TestBed.createComponent(AppAlertComponent);
    const alerts = TestBed.inject(AppAlertService);
    const confirmation = alerts.confirm('Se perderán los cambios.');
    fixture.detectChanges();
    await fixture.whenStable();

    const dialog = fixture.nativeElement.querySelector(
      '.app-alert-confirmation',
    ) as HTMLDialogElement;
    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain('Se perderán los cambios.');

    const stayButton = Array.from(
      dialog.querySelectorAll('button'),
    ).find((button) => button.textContent?.includes('Seguir editando'));
    stayButton?.click();
    fixture.detectChanges();

    await expect(confirmation).resolves.toBe(false);
    expect(dialog.open).toBe(false);
  });

  it('confirms leaving when the user discards the changes', async () => {
    const fixture = TestBed.createComponent(AppAlertComponent);
    const alerts = TestBed.inject(AppAlertService);
    const confirmation = alerts.confirm('Se perderán los cambios.');
    fixture.detectChanges();
    await fixture.whenStable();

    const leaveButton = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>(
        'button',
      ),
    ).find((button) => button.textContent?.includes('Salir sin guardar'));
    leaveButton?.click();
    fixture.detectChanges();

    await expect(confirmation).resolves.toBe(true);
  });
});
