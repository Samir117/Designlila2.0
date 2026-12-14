import { Component, computed, input, numberAttribute } from '@angular/core';
import { AppIconComponent } from '../../../../shared/components/atoms/app-icon/app-icon.component';

const REVIEW_STARS = [1, 2, 3, 4, 5];

@Component({
  selector: 'app-storefront-review-card',
  standalone: true,
  imports: [AppIconComponent],
  templateUrl: './storefront-review-card.component.html',
  styleUrl: './storefront-review-card.component.scss',
})
export class StorefrontReviewCardComponent {
  readonly rating = input(5, { transform: numberAttribute });
  readonly review = input.required<string>();
  readonly author = input.required<string>();
  readonly customerType = input.required<string>();
  readonly image = input.required<string>();
  protected readonly stars = REVIEW_STARS;
  protected readonly normalizedRating = computed(() => {
    const rating = this.rating();
    return Number.isFinite(rating) ? Math.min(5, Math.max(0, Math.floor(rating))) : 0;
  });
}
