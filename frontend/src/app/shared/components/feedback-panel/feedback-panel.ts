import { Component, input } from '@angular/core';

export type FeedbackPanelTone = 'neutral' | 'error';

@Component({
  selector: 'app-feedback-panel',
  standalone: true,
  template: `
    <section
      class="panel"
      [class.error]="tone() === 'error'"
      [attr.role]="tone() === 'error' ? 'alert' : 'status'"
      [attr.aria-live]="tone() === 'error' ? 'assertive' : 'polite'"
    >
      <h2>{{ title() }}</h2>
      @if (message()) {
        <p>{{ message() }}</p>
      }
      <ng-content />
    </section>
  `,
  styleUrl: './feedback-panel.scss',
})
export class FeedbackPanel {
  readonly title = input.required<string>();
  readonly message = input('');
  readonly tone = input<FeedbackPanelTone>('neutral');
}
