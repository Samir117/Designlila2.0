import { Component, input } from '@angular/core';

export interface StorefrontFaqItem {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
}

@Component({
  selector: 'app-storefront-faq',
  standalone: true,
  templateUrl: './storefront-faq.component.html',
  styleUrl: './storefront-faq.component.scss',
})
export class StorefrontFaqComponent {
  readonly items = input.required<readonly StorefrontFaqItem[]>();
}
