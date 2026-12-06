import {
  booleanAttribute,
  Component,
  computed,
  ContentChildren,
  input,
  model,
  output,
  QueryList,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { AppButton } from '../button/button';
import type { ButtonVariant } from '../button/button';
import type { IconName } from '../icon/icon';
import { AppLoading } from '../loading/loading';
import { AppPagination } from '../pagination/pagination';
import {
  AppTableCellTemplate,
  type TableCellContext,
  type TableCellType,
} from './table-cell-template.directive';

export interface TableColumn<T extends object = Record<string, unknown>> {
  key: Extract<keyof T, string>;
  header: string;
  type?: TableCellType;
  sortable?: boolean;
  align?: 'start' | 'center' | 'end';
  formatter?: (value: unknown, row: T) => string;
}

export interface TableRowAction<T extends object = Record<string, unknown>> {
  id: string;
  label: string;
  icon?: IconName;
  variant?: ButtonVariant;
  disabled?: boolean | ((row: T) => boolean);
}

export interface TableSort {
  key: string;
  direction: 'asc' | 'desc';
}

export interface TableActionEvent<T extends object> {
  actionId: string;
  row: T;
}

@Component({
  selector: 'app-table',
  standalone: true,
  imports: [AppButton, AppLoading, AppPagination, NgTemplateOutlet],
  templateUrl: './table.html',
  styleUrl: './table.scss',
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'dl-table-host',
  },
})
export class AppTable<T extends object = Record<string, unknown>> {
  readonly caption = input.required<string>();
  readonly columns = input.required<readonly (string | TableColumn<T>)[]>();
  readonly data = input<readonly T[] | null>(null);
  readonly actions = input<readonly TableRowAction<T>[]>([]);
  readonly loading = input(false, { transform: booleanAttribute });
  readonly loadingMessage = input('Cargando registros...');
  readonly emptyMessage = input('No hay registros para mostrar.');
  readonly sortable = input(false, { transform: booleanAttribute });
  readonly pagination = input(false, { transform: booleanAttribute });
  readonly sortMode = input<'client' | 'server'>('client');
  readonly trackBy = input<((row: T, index: number) => unknown) | null>(null);
  readonly currentPage = model(1);
  readonly pageSize = model(10);
  readonly totalItems = input<number | null>(null);

  readonly actionClick = output<TableActionEvent<T>>();
  readonly sortChange = output<TableSort>();
  readonly pageChange = output<number>();

  protected readonly sort = signal<TableSort | null>(null);
  protected readonly sortedData = computed(() => {
    const rows = this.data() ?? [];
    const sort = this.sort();
    if (!sort || this.sortMode() === 'server') return rows;

    const column = this.columns().find((candidate) => this.columnKey(candidate) === sort.key);
    if (!column || !this.columnSortable(column)) return rows;

    const direction = sort.direction === 'asc' ? 1 : -1;
    return [...rows].sort(
      (left, right) =>
        direction *
        this.compareValues(
          this.cellValue(left, sort.key),
          this.cellValue(right, sort.key),
          this.columnType(column),
        ),
    );
  });
  protected readonly hasPagination = computed(
    () => this.data() !== null && this.pagination() && this.itemCount() > 0,
  );
  protected readonly pageCount = computed(() => {
    if (!this.pagination()) return 1;
    const size = this.validPageSize();
    const total = this.itemCount();
    return size ? Math.max(1, Math.ceil(total / size)) : 1;
  });
  protected readonly effectivePage = computed(() =>
    Math.min(this.pageCount(), Math.max(1, this.currentPage())),
  );
  protected readonly visibleData = computed(() => {
    const rows = this.sortedData();
    if (!this.pagination()) return rows;
    const size = this.validPageSize();

    const dataLength = this.data()?.length ?? 0;
    const totalItems = this.totalItems();
    if (totalItems !== null && totalItems > dataLength) return rows;

    const start = (this.effectivePage() - 1) * size;
    return rows.slice(start, start + size);
  });

  @ContentChildren(AppTableCellTemplate)
  private readonly cellTemplates?: QueryList<AppTableCellTemplate>;

  protected get columnCount(): number {
    return Math.max(1, this.columns().length + (this.actions().length ? 1 : 0));
  }

  protected columnKey(column: string | TableColumn<T>): string {
    return typeof column === 'string' ? column : String(column.key);
  }

  protected columnHeader(column: string | TableColumn<T>): string {
    return typeof column === 'string' ? column : column.header;
  }

  protected columnType(column: string | TableColumn<T>): TableCellType {
    return typeof column === 'string' ? 'text' : (column.type ?? 'text');
  }

  protected columnAlign(column: string | TableColumn<T>): 'start' | 'center' | 'end' {
    return typeof column === 'string' ? 'center' : (column.align ?? 'center');
  }

  protected columnSortable(column: string | TableColumn<T>): boolean {
    return typeof column === 'string' ? this.sortable() : (column.sortable ?? this.sortable());
  }

  protected ariaSort(column: string | TableColumn<T>): 'ascending' | 'descending' | 'none' {
    const currentSort = this.sort();
    if (currentSort?.key !== this.columnKey(column)) return 'none';
    return currentSort.direction === 'asc' ? 'ascending' : 'descending';
  }

  protected sortLabel(column: string | TableColumn<T>): string {
    const header = this.columnHeader(column);
    const currentSort = this.sort();
    const nextDirection =
      currentSort?.key === this.columnKey(column) && currentSort.direction === 'asc'
        ? 'descendente'
        : 'ascendente';
    return `Ordenar por ${header} en orden ${nextDirection}`;
  }

  protected sortBy(column: string | TableColumn<T>): void {
    const key = this.columnKey(column);
    const currentSort = this.sort();
    const direction: TableSort['direction'] =
      currentSort?.key === key && currentSort.direction === 'asc' ? 'desc' : 'asc';
    const nextSort = { key, direction };
    this.sort.set(nextSort);
    this.sortChange.emit(nextSort);
  }

  protected cellValue(row: T, key: string): unknown {
    return key in row ? (Reflect.get(row, key) as unknown) : undefined;
  }

  protected formatCell(row: T, column: string | TableColumn<T>): string {
    const value = this.cellValue(row, this.columnKey(column));
    if (typeof column !== 'string' && column.formatter) {
      return column.formatter(value, row);
    }

    if (value === null || value === undefined) return '—';
    switch (this.columnType(column)) {
      case 'number':
        return typeof value === 'number' && Number.isFinite(value)
          ? new Intl.NumberFormat('es-CO').format(value)
          : String(value);
      case 'currency':
        return typeof value === 'number' && Number.isFinite(value)
          ? new Intl.NumberFormat('es-CO', {
              style: 'currency',
              currency: 'COP',
              maximumFractionDigits: 0,
            }).format(value)
          : String(value);
      case 'date': {
        const date = value instanceof Date ? value : new Date(String(value));
        return Number.isNaN(date.getTime())
          ? String(value)
          : new Intl.DateTimeFormat('es-CO').format(date);
      }
      case 'boolean':
        return typeof value === 'boolean' ? (value ? 'Sí' : 'No') : String(value);
      default:
        return this.toDisplayString(value);
    }
  }

  protected cellTemplateFor(key: string) {
    return (
      this.cellTemplates?.find((template) => template.appTableCell() === key)?.template ?? null
    );
  }

  protected cellContext(row: T, column: string | TableColumn<T>): TableCellContext<unknown> {
    const key = this.columnKey(column);
    return {
      $implicit: row,
      row,
      value: this.cellValue(row, key),
      column: {
        key,
        header: this.columnHeader(column),
        type: this.columnType(column),
      },
    };
  }

  protected rowKey(row: T, index: number): unknown {
    const trackBy = this.trackBy();
    if (trackBy) return trackBy(row, index);
    return 'id' in row ? (Reflect.get(row, 'id') ?? index) : index;
  }

  protected isActionDisabled(action: TableRowAction<T>, row: T): boolean {
    return typeof action.disabled === 'function'
      ? action.disabled(row)
      : (action.disabled ?? false);
  }

  protected emitAction(action: TableRowAction<T>, row: T): void {
    this.actionClick.emit({ actionId: action.id, row });
  }

  protected onPageChange(page: number): void {
    this.currentPage.set(page);
    this.pageChange.emit(page);
  }

  protected onPageSizeChange(pageSize: number): void {
    this.pageSize.set(pageSize);
    this.currentPage.set(1);
    this.pageChange.emit(1);
  }

  protected validPageSize(): number {
    const size = this.pageSize();
    return Number.isInteger(size) && size > 0 ? size : 10;
  }

  protected itemCount(): number {
    const total = this.totalItems();
    return total !== null && Number.isFinite(total)
      ? Math.max(0, Math.floor(total))
      : (this.data()?.length ?? 0);
  }

  private compareValues(left: unknown, right: unknown, type: TableCellType): number {
    if (left === right) return 0;
    if (left === null || left === undefined) return 1;
    if (right === null || right === undefined) return -1;

    if (type === 'number' || type === 'currency') {
      const leftNumber = Number(left);
      const rightNumber = Number(right);
      if (Number.isFinite(leftNumber) && Number.isFinite(rightNumber)) {
        return leftNumber - rightNumber;
      }
    }

    if (type === 'date') {
      const leftDate = new Date(String(left)).getTime();
      const rightDate = new Date(String(right)).getTime();
      if (Number.isFinite(leftDate) && Number.isFinite(rightDate)) {
        return leftDate - rightDate;
      }
    }

    if (typeof left === 'boolean' && typeof right === 'boolean') {
      return Number(left) - Number(right);
    }

    return this.toDisplayString(left).localeCompare(this.toDisplayString(right), 'es');
  }

  private toDisplayString(value: unknown): string {
    if (value instanceof Date) return new Intl.DateTimeFormat('es-CO').format(value);
    if (typeof value === 'object') return '—';
    return String(value);
  }
}
