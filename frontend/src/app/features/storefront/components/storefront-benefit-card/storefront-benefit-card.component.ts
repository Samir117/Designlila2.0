import { Component, input } from '@angular/core';
import {
  AppIconComponent,
  AppIconName,
} from '../../../../shared/components/atoms/app-icon/app-icon.component';

@Component({
  selector: 'app-storefront-benefit-card',
  standalone: true,
  imports: [AppIconComponent],
  templateUrl: './storefront-benefit-card.component.html',
  styleUrl: './storefront-benefit-card.component.scss',
})
export class StorefrontBenefitCardComponent {
  readonly icon = input.required<AppIconName>();
  readonly title = input.required<string>();
  readonly description = input.required<string>();
}
