import { TestBed } from '@angular/core/testing';
import { AppTableComponent } from './app-table.component';
import type { AppTableAction, AppTableColumn, AppTableRow } from './app-table.component';

describe('AppTableComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppTableComponent],
    }).compileComponents();
  });

  it('renders configured columns, values, and an empty state', () => {
    const fixture = TestBed.createComponent(AppTableComponent);
    const columns: AppTableColumn[] = [
      { key: 'reference', label: '# Orden' },
      {
        key: 'status',
        label: 'Estado',
        statusMap: {
          delivered: { label: 'Entregado', variant: 'success' },
        },
      },
    ];
    const rows: AppTableRow[] = [
      { reference: '123456', status: 'delivered' },
    ];
    fixture.componentRef.setInput('columns', columns);
    fixture.componentRef.setInput('rows', rows);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('thead th')).toHaveLength(2);
    expect(host.textContent).toContain('123456');
    expect(host.querySelector('.app-badge--success')?.textContent?.trim()).toBe(
      'Entregado',
    );

    fixture.componentRef.setInput('rows', []);
    fixture.detectChanges();
    expect(host.querySelector('.app-table__empty')?.textContent?.trim()).toBe(
      'No hay datos para mostrar.',
    );
  });

  it('emits the selected action with its row', () => {
    const fixture = TestBed.createComponent(AppTableComponent);
    const row: AppTableRow = { reference: '123456' };
    const action: AppTableAction = {
      id: 'edit',
      label: 'Editar pedido',
      icon: 'pencil',
    };
    fixture.componentRef.setInput('columns', [
      { key: 'reference', label: '# Orden' },
    ]);
    fixture.componentRef.setInput('rows', [row]);
    fixture.componentRef.setInput('actions', [action]);
    fixture.componentRef.setInput('rowLabelKey', 'reference');
    fixture.detectChanges();

    let emitted: { actionId: string; row: AppTableRow } | undefined;
    fixture.componentInstance.actionClick.subscribe((event) => {
      emitted = event;
    });

    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '[aria-label="Editar pedido 123456"]',
    );
    if (!button) {
      throw new Error('The configured row action was not rendered.');
    }
    button.click();

    expect(emitted).toEqual({ actionId: 'edit', row });
  });
});
