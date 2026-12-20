import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  ElementRef,
  PLATFORM_ID,
  effect,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { AppAlertService } from '../../../services/app-alert.service';

export type AppModalSize = 'small' | 'medium' | 'large';

@Component({
  selector: 'app-modal',
  standalone: true,
  templateUrl: './app-modal.component.html',
  styleUrl: './app-modal.component.scss',
})
export class AppModalComponent {
  readonly open = input(false);
  readonly title = input.required<string>();
  readonly size = input<AppModalSize>('medium');
  readonly hasUnsavedChanges = input(false);
  readonly close = output<void>();

  private readonly platformId = inject(PLATFORM_ID);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private readonly alerts = inject(AppAlertService);

  constructor() {
    effect(() => {
      const dialog = this.dialog()?.nativeElement;
      if (!dialog || !isPlatformBrowser(this.platformId)) {
        return;
      }

      if (this.open() && !dialog.open) {
        dialog.showModal();
      } else if (!this.open() && dialog.open) {
        dialog.close();
      }
    });
  }

  async requestClose(): Promise<void> {
    if (this.hasUnsavedChanges() && isPlatformBrowser(this.platformId)) {
      const confirmed = await this.alerts.confirm(
        'Tienes cambios sin guardar. Si sales ahora, se perderán.',
      );
      if (!confirmed) {
        return;
      }
    }

    this.close.emit();
  }

  protected handleCancel(event: Event): void {
    event.preventDefault();
    this.requestClose();
  }

  protected handleBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.requestClose();
    }
  }



}
