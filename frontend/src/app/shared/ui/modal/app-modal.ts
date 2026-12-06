import { isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  input,
  model,
  OnChanges,
  PLATFORM_ID,
  SimpleChanges,
  ViewChild,
  ViewEncapsulation,
  inject,
} from '@angular/core';

@Component({
  selector: 'app-modal',
  standalone: true,
  template: `
    <dialog
      #dialog
      class="dl-modal"
      [attr.aria-label]="ariaLabel()"
      (click)="onDialogClick($event)"
      (close)="onDialogClose()"
    >
      <div class="dl-modal__content">
        <ng-content />
      </div>
    </dialog>
  `,
  styleUrl: './app-modal.css',
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'dl-modal-host',
  },
})
export class AppModal implements AfterViewInit, OnChanges {
  readonly open = model(false);
  readonly ariaLabel = input.required<string>({ alias: 'aria-label' });

  @ViewChild('dialog') private dialog?: ElementRef<HTMLDialogElement>;

  private readonly platformId = inject(PLATFORM_ID);

  ngOnChanges(_changes: SimpleChanges): void {
    this.syncDialog();
  }

  ngAfterViewInit(): void {
    this.syncDialog();
  }

  onDialogClick(event: MouseEvent): void {
    const dialog = this.dialog?.nativeElement;
    if (!dialog || event.target !== dialog) return;

    const bounds = dialog.getBoundingClientRect();
    const clickedOutside =
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom;

    if (clickedOutside) this.closeDialog();
  }

  onDialogClose(): void {
    if (this.open()) this.open.set(false);
  }

  private syncDialog(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const dialog = this.dialog?.nativeElement;
    if (!dialog) return;

    if (this.open() && !dialog.open) {
      dialog.showModal();
    } else if (!this.open() && dialog.open) {
      dialog.close();
    }
  }

  private closeDialog(): void {
    this.open.set(false);

    const dialog = this.dialog?.nativeElement;
    if (dialog?.open) dialog.close();
  }
}
