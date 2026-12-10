import { Component, signal } from '@angular/core';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { AppInputComponent } from '../../../../../shared/components/atoms/app-input/app-input.component';
import { AppSelectComponent } from '../../../../../shared/components/atoms/app-select/app-select.component';
import { AppCardComponent } from '../../../../../shared/components/molecules/app-card/app-card.component';
import { AppTableComponent } from '../../../../../shared/components/molecules/app-table/app-table.component';
import { AppPageHeaderComponent } from '../../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { ManualOrderModalComponent } from '../manual-order-modal/manual-order-modal.component';

@Component({
  selector: 'app-orders-management',
  standalone: true,
  imports: [
    AppButtonComponent,
    AppCardComponent,
    AppInputComponent,
    AppSelectComponent,
    AppTableComponent,
    AppPageHeaderComponent,
    ManualOrderModalComponent,
  ],
  templateUrl: './orders-management.component.html',
  styleUrl: './orders-management.component.scss',
})
export class OrdersManagementComponent {
  protected readonly isOrderModalOpen = signal(false);

  protected readonly opcionesEstado = [
    { value: '1', label: 'Todos los estados' },
    { value: '2', label: 'Pendientes' },
    { value: '3', label: 'Confirmados' },
    { value: '4', label: 'Cancelados' },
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
