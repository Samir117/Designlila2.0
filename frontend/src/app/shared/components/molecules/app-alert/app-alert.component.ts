import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  ElementRef,
  PLATFORM_ID,
  effect,
  inject,
  viewChild,
} from '@angular/core';
import { AppAlertService } from '../../../services/app-alert.service';

@Component({
  selector: 'app-alert',
  standalone: true,
  templateUrl: './app-alert.component.html',
  styleUrl: './app-alert.component.scss',
})
export class AppAlertComponent {
  protected readonly alerts = inject(AppAlertService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly confirmationDialog =
    viewChild<ElementRef<HTMLDialogElement>>('confirmationDialog');

  constructor() {
    effect(() => {
      const dialog = this.confirmationDialog()?.nativeElement;
      if (!dialog || !isPlatformBrowser(this.platformId)) {
        return;
      }

      if (
        this.alerts.currentAlert()?.type === 'confirmation' &&
        !dialog.open
      ) {
        dialog.showModal();
      } else if (
        this.alerts.currentAlert()?.type !== 'confirmation' &&
        dialog.open
      ) {
        dialog.close();
      }
    });
  }

  protected handleConfirmationCancel(event: Event): void {
    event.preventDefault();
    this.alerts.dismiss();
  }
}
