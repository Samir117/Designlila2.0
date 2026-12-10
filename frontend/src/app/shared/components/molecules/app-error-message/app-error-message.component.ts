import { Component, input } from '@angular/core';

@Component({
  selector: 'app-error-message',
  standalone: true,
  templateUrl: './app-error-message.component.html',
  styleUrl: './app-error-message.component.scss',
})
export class AppErrorMessageComponent {
  readonly message = input<string | null>(null);
}
