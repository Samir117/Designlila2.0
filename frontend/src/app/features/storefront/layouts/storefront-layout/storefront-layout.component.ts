import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { StorefrontFooterComponent } from '../../components/storefront-footer/storefront-footer.component';

@Component({
  selector: 'app-storefront-layout',
  standalone: true,
  imports: [RouterOutlet, StorefrontFooterComponent],
  templateUrl: './storefront-layout.component.html',
  styleUrl: './storefront-layout.component.scss',
})
export class StorefrontLayoutComponent {}
