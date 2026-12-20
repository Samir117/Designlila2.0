import { Injectable, signal } from '@angular/core';

export type AppAlertType = 'success' | 'error' | 'info';

export interface AppAlert {
  id: number;
  message: string;
  type: AppAlertType;
}

export interface AppAlertConfirmation {
  id: number;
  message: string;
  type: 'confirmation';
}

export type AppAlertState = AppAlert | AppAlertConfirmation;

@Injectable({ providedIn: 'root' })
export class AppAlertService {
  readonly currentAlert = signal<AppAlertState | null>(null);
  private nextId = 0;
  private timeout: ReturnType<typeof setTimeout> | null = null;
  private confirmationResolver: ((confirmed: boolean) => void) | null = null;

  success(message: string): void { this.show(message, 'success'); }
  error(message: string): void { this.show(message, 'error'); }
  info(message: string): void { this.show(message, 'info'); }

  confirm(message: string): Promise<boolean> {
    this.clearTimeout();
    this.resolveConfirmation(false);
    this.currentAlert.set({
      id: ++this.nextId,
      message,
      type: 'confirmation',
    });

    return new Promise((resolve) => {
      this.confirmationResolver = resolve;
    });
  }

  confirmAction(): void {
    this.clearTimeout();
    this.resolveConfirmation(true);
    this.currentAlert.set(null);
  }

  dismiss(): void {
    this.clearTimeout();
    this.resolveConfirmation(false);
    this.currentAlert.set(null);
  }

  private show(message: string, type: AppAlertType): void {
    this.clearTimeout();
    this.resolveConfirmation(false);
    const id = ++this.nextId;
    this.currentAlert.set({ id, message, type });
    this.timeout = setTimeout(() => {
      if (this.currentAlert()?.id === id) this.currentAlert.set(null);
      this.timeout = null;
    }, 5000);
  }

  private resolveConfirmation(confirmed: boolean): void {
    const resolve = this.confirmationResolver;
    this.confirmationResolver = null;
    resolve?.(confirmed);
  }

  private clearTimeout(): void {
    if (this.timeout !== null) {
      globalThis.clearTimeout(this.timeout);
      this.timeout = null;
    }
  }
}
