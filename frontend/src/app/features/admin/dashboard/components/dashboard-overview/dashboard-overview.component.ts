import { Component, signal } from '@angular/core';
import { AppIconComponent } from '../../../../../shared/components/atoms/app-icon/app-icon.component';
import { AppCardComponent } from '../../../../../shared/components/molecules/app-card/app-card.component';
import { AppPageHeaderComponent } from '../../../../../shared/components/organisms/app-page-header/app-page-header.component';
@Component({
  selector: 'app-dashboard-overview',
  standalone: true,
  imports: [AppCardComponent, AppIconComponent, AppPageHeaderComponent],
  templateUrl: './dashboard-overview.component.html',
  styleUrl: './dashboard-overview.component.scss',
})
export class DashboardOverviewComponent {}
