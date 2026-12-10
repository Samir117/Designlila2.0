import { Injectable, signal } from '@angular/core';

export type AppAlertType = 'success' | 'error' | 'info';

export interface AppAlert {
  id: number;
  message: string;
  type: AppAlertType;
}

@Injectable({ providedIn: 'root' })
export class AppAlertService {
  readonly currentAlert = signal<AppAlert | null>(null);
  private nextId = 0;
  private timeout: ReturnType<typeof setTimeout> | null = null;

  success(message: string): void { this.show(message, 'success'); }
  error(message: string): void { this.show(message, 'error'); }
  info(message: string): void { this.show(message, 'info'); }

  dismiss(): void {
    this.clearTimeout();
    this.currentAlert.set(null);
  }

  private show(message: string, type: AppAlertType): void {
    this.clearTimeout();
    const id = ++this.nextId;
    this.currentAlert.set({ id, message, type });
    this.timeout = setTimeout(() => {
      if (this.currentAlert()?.id === id) this.currentAlert.set(null);
      this.timeout = null;
    }, 5000);
  }

  private clearTimeout(): void {
    if (this.timeout !== null) {
      globalThis.clearTimeout(this.timeout);
      this.timeout = null;
    }
  }
}
