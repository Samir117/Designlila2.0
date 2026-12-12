import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppIconComponent } from '../../../../shared/components/atoms/app-icon/app-icon.component';

@Component({
  selector: 'app-storefront-footer',
  standalone: true,
  imports: [RouterLink, AppIconComponent],
  templateUrl: './storefront-footer.component.html',
  styleUrl: './storefront-footer.component.scss',
})
export class StorefrontFooterComponent {}
