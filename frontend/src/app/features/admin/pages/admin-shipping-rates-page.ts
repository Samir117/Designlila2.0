import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import {
  AdminShippingRatesService,
  ShippingRate,
  ShippingRateDraft,
} from '../data-access/admin-shipping-rates.service';

function emptyDraft(): ShippingRateDraft {
  return {
    city: '',
    department: '',
    shipping_cost: '',
    active: true,
  };
}

@Component({
  selector: 'app-admin-shipping-rates-page',
  standalone: true,
  imports: [CurrencyPipe, FormsModule],
  template: `
    <section aria-labelledby="shipping-rates-title">
      <div class="page-heading">
        <div>
          <p class="eyebrow">Configuración</p>
          <h1 id="shipping-rates-title">Tarifas de envío</h1>
          <p>
            Configura el costo por ciudad y departamento. Los productos digitales
            no tienen tarifa de envío; los pedidos físicos necesitan una tarifa activa.
          </p>
        </div>
        <button type="button" class="primary" (click)="newRate()">Nueva tarifa</button>
      </div>

      @if (message()) { <p class="success" role="status">{{ message() }}</p> }
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }

      @if (formOpen()) {
        <form class="editor" (ngSubmit)="save()" #rateForm="ngForm">
          <div class="form-heading">
            <h2>{{ editingId() ? 'Editar tarifa' : 'Crear tarifa' }}</h2>
            <button type="button" class="quiet" (click)="closeForm()">Cancelar</button>
          </div>
          <div class="fields">
            <label>
              Ciudad o municipio
              <input
                name="city"
                required
                maxlength="100"
                autocomplete="address-level2"
                [(ngModel)]="draft.city"
              />
            </label>
            <label>
              Departamento
              <input
                name="department"
                required
                maxlength="100"
                autocomplete="address-level1"
                [(ngModel)]="draft.department"
              />
            </label>
            <label>
              Costo de envío (COP)
              <input
                name="shippingCost"
                type="text"
                inputmode="decimal"
                required
                maxlength="13"
                pattern="(0|[1-9][0-9]{0,9})(\\.[0-9]{1,2})?"
                placeholder="12000.00"
                [(ngModel)]="draft.shipping_cost"
              />
            </label>
            <label class="checkbox">
              <input name="active" type="checkbox" [(ngModel)]="draft.active" />
              Tarifa activa
            </label>
          </div>
          <p class="hint">
            Se identifica el destino por ciudad y departamento. Si no hay una tarifa
            activa para el destino, el pedido físico no podrá finalizarse.
          </p>
          <div class="form-actions">
            <button type="submit" class="primary" [disabled]="rateForm.invalid || saving()">
              {{ saving() ? 'Guardando…' : 'Guardar tarifa' }}
            </button>
            <button type="button" class="quiet" (click)="closeForm()">Cancelar</button>
          </div>
        </form>
      }

      @if (loading()) {
        <p role="status">Cargando tarifas…</p>
      } @else if (rates().length) {
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ciudad o municipio</th>
                <th>Departamento</th>
                <th>Costo de envío</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (rate of rates(); track rate.id) {
                <tr>
                  <td><strong>{{ rate.city }}</strong></td>
                  <td>{{ rate.department }}</td>
                  <td>{{ rate.shipping_cost | currency: 'COP' : 'symbol' : '1.0-2' : 'es-CO' }}</td>
                  <td>{{ rate.active ? 'Activa' : 'Inactiva' }}</td>
                  <td class="actions">
                    <button type="button" class="quiet" (click)="editRate(rate)">Editar</button>
                    @if (rate.active) {
                      <button type="button" class="danger" (click)="deactivate(rate)">
                        Desactivar
                      </button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else {
        <p>Aún no hay tarifas configuradas. Agrega destinos antes de habilitar pedidos físicos.</p>
      }
    </section>
  `,
  styles: `
    h1 { margin:.1em 0; color:var(--color-heading); font:500 clamp(2rem,5vw,3rem) var(--font-display); }
    h2 { margin:0; color:var(--color-heading); font:500 1.6rem var(--font-display); }
    .eyebrow { margin:0; color:var(--color-accent); font-weight:700; }
    .page-heading,.form-heading,.form-actions { display:flex; align-items:center; justify-content:space-between; gap:14px; }
    .page-heading { margin-bottom:24px; }
    button { min-height:40px; padding:8px 14px; border:1px solid var(--color-border); border-radius:var(--radius-pill); background:var(--color-background); color:var(--color-heading); font:inherit; font-weight:650; cursor:pointer; }
    button:disabled { cursor:not-allowed; opacity:.55; }
    button.primary { border-color:var(--color-accent); background:var(--color-accent); color:var(--color-background); }
    button.danger { color:var(--color-danger); }
    .editor { margin:24px 0; padding:24px; border:1px solid var(--color-border); border-radius:var(--radius-card); background:var(--color-background); }
    .fields { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; margin-top:20px; }
    label { display:grid; gap:6px; font-weight:600; }
    input { width:100%; min-height:42px; padding:9px 11px; border:1px solid var(--color-border); border-radius:8px; background:var(--color-background); color:var(--color-body); font:inherit; }
    label.checkbox { display:flex; align-items:center; gap:10px; }
    label.checkbox input { width:18px; min-height:18px; }
    .hint { color:var(--color-body-muted); }
    .form-actions { justify-content:flex-start; margin-top:20px; }
    .table-wrap { overflow-x:auto; border:1px solid var(--color-border); border-radius:12px; }
    table { width:100%; border-collapse:collapse; text-align:left; }
    th,td { padding:13px 15px; border-bottom:1px solid var(--color-border); vertical-align:middle; }
    th { background:var(--color-secondary); color:var(--color-heading); }
    tbody tr:last-child td { border-bottom:0; }
    .actions { white-space:nowrap; }
    .actions button+button { margin-left:6px; }
    .error { color:var(--color-danger); }
    .success { color:var(--color-success); }
    .quiet { background:transparent; }
    @media(max-width:650px) {
      .page-heading,.form-heading { align-items:flex-start; flex-direction:column; }
      .fields { grid-template-columns:1fr; }
    }
  `,
})
export class AdminShippingRatesPage {
  private readonly shippingRates = inject(AdminShippingRatesService);
  private readonly destroyRef = inject(DestroyRef);

  readonly rates = signal<ShippingRate[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly formOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly error = signal('');
  readonly message = signal('');

  draft = emptyDraft();

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.shippingRates.getRates().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (rates) => {
        this.rates.set(rates);
        this.loading.set(false);
      },
      error: (error: unknown) => this.fail(error, 'No se pudieron cargar las tarifas.'),
    });
  }

  newRate(): void {
    this.draft = emptyDraft();
    this.editingId.set(null);
    this.formOpen.set(true);
    this.message.set('');
    this.error.set('');
  }

  editRate(rate: ShippingRate): void {
    this.draft = {
      city: rate.city,
      department: rate.department,
      shipping_cost: rate.shipping_cost,
      active: rate.active !== 0,
    };
    this.editingId.set(rate.id);
    this.formOpen.set(true);
    this.message.set('');
    this.error.set('');
  }

  save(): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    this.message.set('');
    const draft: ShippingRateDraft = {
      ...this.draft,
      city: this.draft.city.trim(),
      department: this.draft.department.trim(),
      shipping_cost: this.draft.shipping_cost.trim(),
    };
    this.shippingRates.saveRate(draft, this.editingId() ?? undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.formOpen.set(false);
          this.message.set('Tarifa guardada correctamente.');
          this.load();
        },
        error: (error: unknown) => {
          this.saving.set(false);
          this.fail(error, 'No se pudo guardar la tarifa.');
        },
      });
  }

  deactivate(rate: ShippingRate): void {
    if (!confirm(`¿Desactivar la tarifa para ${rate.city}, ${rate.department}?`)) return;
    this.error.set('');
    this.shippingRates.deactivateRate(rate.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.message.set('Tarifa desactivada.');
          this.load();
        },
        error: (error: unknown) => this.fail(error, 'No se pudo desactivar la tarifa.'),
      });
  }

  closeForm(): void {
    this.formOpen.set(false);
    this.error.set('');
  }

  private fail(error: unknown, fallback: string): void {
    this.loading.set(false);
    const message =
      error instanceof HttpErrorResponse
        ? error.error?.error?.message
        : error instanceof Error
          ? error.message
          : null;
    this.error.set(typeof message === 'string' ? message : fallback);
  }
}
