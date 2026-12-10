import { Component } from '@angular/core';
import { AppIconComponent } from '../../../../../shared/components/atoms/app-icon/app-icon.component';
import { AppInputComponent } from '../../../../../shared/components/atoms/app-input/app-input.component';
import { AppSelectComponent } from '../../../../../shared/components/atoms/app-select/app-select.component';
import { AppCardComponent } from '../../../../../shared/components/molecules/app-card/app-card.component';
import { AppTableComponent } from '../../../../../shared/components/molecules/app-table/app-table.component';
import { AppPageHeaderComponent } from '../../../../../shared/components/organisms/app-page-header/app-page-header.component';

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
  ],
  templateUrl: './dashboard-overview.component.html',
  styleUrl: './dashboard-overview.component.scss',
})
export class DashboardOverviewComponent {
  protected readonly opciones = [
    { value: '1', label: 'Ordenar A-Z' },
    { value: '2', label: 'Ordenar por fecha' },
  ];

  protected readonly orderColumns = [
    'Referencia',
    'Fecha',
    'Cliente',
    'Estado',
    'Total',
    'Acciones',
  ];
}
