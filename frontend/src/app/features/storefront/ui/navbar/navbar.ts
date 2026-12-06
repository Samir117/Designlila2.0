import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AppIcon, AppSearch } from '../../../../shared/components';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, AppIcon, AppSearch],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
})
export class AppNavbar {}
