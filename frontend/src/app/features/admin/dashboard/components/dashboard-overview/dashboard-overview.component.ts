import { Component, signal } from '@angular/core';
import { AppIconComponent } from '../../../../../shared/components/atoms/app-icon/app-icon.component';
import { AppInputComponent } from '../../../../../shared/components/atoms/app-input/app-input.component';
import { AppSelectComponent } from '../../../../../shared/components/atoms/app-select/app-select.component';
import { AppCardComponent } from '../../../../../shared/components/molecules/app-card/app-card.component';
import { AppTableComponent } from '../../../../../shared/components/molecules/app-table/app-table.component';
import { AppPageHeaderComponent } from '../../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { PedidoListado } from '../../modelos/pedidos.models';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { MonedaPipe } from '../../../../../shared/pipes/moneda.pipe';
@Component({
  selector: 'app-dashboard-overview',
  standalone: true,
  imports: [
    AppCardComponent,
    AppIconComponent,
    AppInputComponent,
    AppSelectComponent,
    AppTableComponent,
    AppPageHeaderComponent,
    AppButtonComponent,
    MonedaPipe,
  ],
  templateUrl: './dashboard-overview.component.html',
  styleUrl: './dashboard-overview.component.scss',
})
export class DashboardOverviewComponent {}
