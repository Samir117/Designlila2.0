import { Component } from '@angular/core';
import { AppPageHeaderComponent } from '../../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { AppCardComponent } from '../../../../../shared/components/molecules/app-card/app-card.component';
import { AppInputComponent } from '../../../../../shared/components/atoms/app-input/app-input.component';

@Component({
  selector: 'app-categoria-management',
  imports: [AppPageHeaderComponent, AppButtonComponent, AppCardComponent, AppInputComponent],
  templateUrl: './categoria-management.html',
  styleUrl: './categoria-management.scss',
})
export class CategoriaManagement {}
