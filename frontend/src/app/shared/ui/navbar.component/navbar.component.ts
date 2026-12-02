import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import {AppIcon} from '../app-icon/app-icon';
import {AppSearch} from '../search/app-search';
@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive,AppIcon,AppSearch],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css',
})
export class NavbarComponent {

}
