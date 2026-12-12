import { Component, computed, DestroyRef, signal, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  EMPTY,
  Subject,
  catchError,
  debounceTime,
  finalize,
  merge,
  startWith,
  switchMap,
} from 'rxjs';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { AppInputComponent } from '../../../../../shared/components/atoms/app-input/app-input.component';
import { AppSelectComponent } from '../../../../../shared/components/atoms/app-select/app-select.component';
import { AppSkeletonComponent } from '../../../../../shared/components/atoms/app-skeleton/app-skeleton.component';
import { AppCardComponent } from '../../../../../shared/components/molecules/app-card/app-card.component';
import { AppTableComponent } from '../../../../../shared/components/molecules/app-table/app-table.component';
import { AppPageHeaderComponent } from '../../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { ManualOrderModalComponent } from '../manual-order-modal/manual-order-modal.component';
import { EstadoPedido, ListaPedidos, PedidoListado } from '../../modelos/pedidos.models';
import { PedidosService } from '../../services/pedidos.service';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { MonedaPipe } from '../../../../../shared/pipes/moneda.pipe';
import { OrderDetailModalComponent } from '../order-detail-modal/order-detail-modal.component';
import { AppErrorMessageComponent } from '../../../../../shared/components/molecules/app-error-message/app-error-message.component';

type FiltroEstadoPedido = EstadoPedido | 'todos';

@Component({
  selector: 'app-orders-management',
  standalone: true,
  imports: [
    AppButtonComponent,
    AppCardComponent,
    AppInputComponent,
    AppSelectComponent,
    AppSkeletonComponent,
    AppTableComponent,
    AppPageHeaderComponent,
    ManualOrderModalComponent,
    OrderDetailModalComponent,
    MonedaPipe,
    AppErrorMessageComponent,
    ReactiveFormsModule,
  ],
  templateUrl: './orders-management.component.html',
  styleUrl: './orders-management.component.scss',
})
export class OrdersManagementComponent {
  private readonly destroyRef = inject(DestroyRef);
  protected readonly isOrderModalOpen = signal(false);
  protected readonly selectedOrderId = signal<number | null>(null);
  protected readonly pedidos = signal<PedidoListado[]>([]);
  protected readonly paginacion = signal<ListaPedidos['pagination'] | null>(null);
  protected readonly cargandoPedidos = signal(false);
  protected readonly errorPedidos = signal<string | null>(null);
  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly statusControl = new FormControl<FiltroEstadoPedido>('todos', {
    nonNullable: true,
  });
  readonly lista = computed(() => this.pedidos());
  readonly pedidosService = inject(PedidosService);
  readonly mensaje = inject(MensajeErrorService);
  readonly abreModal = signal(() => this.isOrderModalOpen.set(true));
  readonly cierraModal = signal(() => this.isOrderModalOpen.set(false));
  private readonly reloadOrders$ = new Subject<void>();

  protected readonly opcionesEstado = [
    { value: 'todos', label: 'Todos los estados' },
    { value: 'pendiente_pago', label: 'Pendiente de pago' },
    { value: 'pago_confirmado', label: 'Pago confirmado' },
    { value: 'en_preparacion', label: 'En preparación' },
    { value: 'listo_para_envio', label: 'Listo para envío' },
    { value: 'enviado', label: 'Enviado' },
    { value: 'entregado', label: 'Entregado' },
    { value: 'cancelado', label: 'Cancelado' },
    { value: 'reembolsado', label: 'Reembolsado' },
  ];

  protected readonly orderColumns = [
    '#',
    'Cliente',
    'Fecha Agendado',
    'Fecha Entrega',
    'Estado',
    'Domicilio',
    'Valor Productos',
    'Total',
    'Acciones',
  ];

  ngOnInit(): void {
    this.conectarFiltros();
  }

  protected openOrderDetails(orderId: number): void {
    this.selectedOrderId.set(orderId);
    this.abreModal();
  }

  protected closeOrderDetails(): void {
    this.selectedOrderId.set(null);
  }

  cargarPedidos(): void {
    this.reloadOrders$.next();
  }

  private conectarFiltros(): void {
    merge(
      this.searchControl.valueChanges.pipe(debounceTime(300)),
      this.statusControl.valueChanges,
      this.reloadOrders$,
    )
      .pipe(
        startWith(null),
        switchMap(() => {
          this.errorPedidos.set(null);
          this.cargandoPedidos.set(true);

          const status = this.statusControl.value === 'todos' ? null : this.statusControl.value;
          return this.pedidosService.getPedidos(this.searchControl.value.trim(), status).pipe(
            catchError((error: unknown) => {
              this.pedidos.set([]);
              this.paginacion.set(null);
              this.errorPedidos.set(this.mensaje.obtener(error));
              return EMPTY;
            }),
            finalize(() => this.cargandoPedidos.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((response) => {
        this.pedidos.set(response.items);
        this.paginacion.set(response.pagination);
      });
  }
}
