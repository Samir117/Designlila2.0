import { Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AppIconComponent } from '../../atoms/app-icon/app-icon.component';
import type { AppIconName } from '../../atoms/app-icon/app-icon.component';

@Component({
  selector: 'app-navigation-item',
  standalone: true,
  imports: [AppIconComponent, RouterLink, RouterLinkActive],
  templateUrl: './app-navigation-item.component.html',
  styleUrl: './app-navigation-item.component.scss',
})
export class AppNavigationItemComponent {
  readonly label = input.required<string>();
  readonly icon = input.required<AppIconName>();
  readonly routerLink = input<string | null>(null);
}
