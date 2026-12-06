import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppBadge } from './badge/badge';
import { AppPagination } from './pagination/pagination';
import { AppTable } from './table/table';
import { AppTableCellTemplate } from './table/table-cell-template.directive';
import type { TableActionEvent, TableColumn, TableRowAction, TableSort } from './table/table';

interface InventoryRow {
  id: number;
  name: string;
  status: string;
}

@Component({
  standalone: true,
  imports: [AppTable, AppTableCellTemplate, AppBadge],
  template: `
    <app-table
      caption="Inventario"
      [columns]="columns"
      [data]="rows"
      [actions]="actions"
      [sortable]="true"
      [loading]="loading"
      emptyMessage="No hay inventario."
      (sortChange)="recordSort($event)"
      (actionClick)="recordAction($event)"
    >
      <ng-template appTableCell="status" let-value="value">
        <app-badge [label]="displayStatus(value)" variant="info" size="sm" />
      </ng-template>
    </app-table>
  `,
})
class TableHost {
  readonly columns: readonly TableColumn<InventoryRow>[] = [
    { key: 'name', header: 'Nombre', sortable: true, align: 'start' },
    { key: 'status', header: 'Estado' },
  ];
  readonly rows: InventoryRow[] = [
    { id: 2, name: 'Zafiro', status: 'Disponible' },
    { id: 1, name: 'Ámbar', status: 'Agotado' },
  ];
  readonly actions: readonly TableRowAction<InventoryRow>[] = [
    { id: 'inspect', label: 'Ver' },
  ];
  readonly sorts: TableSort[] = [];
  readonly receivedActions: TableActionEvent<InventoryRow>[] = [];
  loading = false;

  displayStatus(value: unknown): string {
    return typeof value === 'string' ? value : '—';
  }

  recordSort(sort: TableSort): void {
    this.sorts.push(sort);
  }

  recordAction(action: TableActionEvent<InventoryRow>): void {
    this.receivedActions.push(action);
  }
}

afterEach(() => TestBed.resetTestingModule());

describe('AppTable', () => {
  let fixture: ComponentFixture<TableHost>;

  it('renders typed rows, custom badge cells, actions, and a responsive region', async () => {
    await TestBed.configureTestingModule({ imports: [TableHost] }).compileComponents();
    fixture = TestBed.createComponent(TableHost);
    fixture.detectChanges();

    const region = fixture.nativeElement.querySelector('.dl-table-scroll') as HTMLElement;
    const rows = fixture.nativeElement.querySelectorAll('.dl-table tbody tr');
    expect(region.getAttribute('role')).toBe('region');
    expect(region.getAttribute('tabindex')).toBe('0');
    expect(rows.length).toBe(2);
    expect(fixture.nativeElement.querySelector('app-badge')?.textContent).toContain(
      'Disponible',
    );

    const actionButton = fixture.nativeElement.querySelector(
      '.dl-table__actions app-button button',
    ) as HTMLButtonElement;
    actionButton.click();
    expect(fixture.componentInstance.receivedActions[0]).toEqual({
      actionId: 'inspect',
      row: { id: 2, name: 'Zafiro', status: 'Disponible' },
    });
  });

  it('sorts rows and emits sort state', async () => {
    await TestBed.configureTestingModule({ imports: [TableHost] }).compileComponents();
    fixture = TestBed.createComponent(TableHost);
    fixture.detectChanges();

    const sortButton = fixture.nativeElement.querySelector(
      'thead button',
    ) as HTMLButtonElement;
    sortButton.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.sorts).toEqual([{ key: 'name', direction: 'asc' }]);
    expect(fixture.nativeElement.querySelector('tbody tr')?.textContent).toContain('Ámbar');
  });

  it('announces loading and empty states', async () => {
    await TestBed.configureTestingModule({ imports: [TableHost] }).compileComponents();
    fixture = TestBed.createComponent(TableHost);
    fixture.componentInstance.loading = true;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain(
      'Cargando registros',
    );

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({ imports: [TableHost] }).compileComponents();
    fixture = TestBed.createComponent(TableHost);
    fixture.componentInstance.rows.splice(0);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No hay inventario.');
  });
});

describe('AppPagination', () => {
  it('emits page and page-size changes and disables boundary navigation', async () => {
    await TestBed.configureTestingModule({ imports: [AppPagination] }).compileComponents();
    const fixture = TestBed.createComponent(AppPagination);
    fixture.componentRef.setInput('currentPage', 1);
    fixture.componentRef.setInput('totalPages', 3);
    fixture.componentRef.setInput('pageSize', 10);
    fixture.componentRef.setInput('totalItems', 23);
    fixture.detectChanges();

    const pageChange = vi.fn();
    const pageSizeChange = vi.fn();
    fixture.componentInstance.pageChange.subscribe(pageChange);
    fixture.componentInstance.pageSizeChange.subscribe(pageSizeChange);

    const buttons = fixture.nativeElement.querySelectorAll(
      'app-button button',
    ) as NodeListOf<HTMLButtonElement>;
    buttons[1].click();
    expect(pageChange).toHaveBeenCalledWith(2);
    expect(fixture.nativeElement.querySelector('nav').getAttribute('aria-label')).toBe(
      'Paginación',
    );

    const pageSize = fixture.nativeElement.querySelector('select') as HTMLSelectElement;
    pageSize.value = '25';
    pageSize.dispatchEvent(new Event('change', { bubbles: true }));
    expect(pageSizeChange).toHaveBeenCalledWith(25);

    fixture.componentRef.setInput('currentPage', 3);
    fixture.detectChanges();
    expect(buttons[1].disabled).toBe(true);
  });
});
