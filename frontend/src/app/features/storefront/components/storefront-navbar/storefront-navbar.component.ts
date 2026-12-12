import { Component } from '@angular/core';
import { AppInputComponent } from '../../../../shared/components/atoms/app-input/app-input.component';
import { AppButtonComponent } from '../../../../shared/components/atoms/app-button/app-button.component';

@Component({
  selector: 'app-storefront-navbar',
  standalone: true,
  templateUrl: './storefront-navbar.component.html',
  styleUrl: './storefront-navbar.component.scss',
  imports: [AppInputComponent, AppButtonComponent],
})
export class StorefrontNavbarComponent {}
