import { Component, input } from '@angular/core';

@Component({
  selector: 'app-page-header',
  standalone: true,
  templateUrl: './app-page-header.component.html',
  styleUrl: './app-page-header.component.scss',
})
export class AppPageHeaderComponent {
  readonly title = input.required<string>();
  readonly description = input('');
  readonly eyebrow = input('');
}
