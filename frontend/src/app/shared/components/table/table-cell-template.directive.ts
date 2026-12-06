import { Directive, input, TemplateRef } from '@angular/core';

export type TableCellType = 'text' | 'number' | 'date' | 'currency' | 'boolean';

export interface TableCellColumnContext {
  key: string;
  header: string;
  type: TableCellType;
}

export interface TableCellContext<T = unknown> {
  $implicit: T;
  row: T;
  value: unknown;
  column: TableCellColumnContext;
}

@Directive({
  selector: 'ng-template[appTableCell]',
  standalone: true,
})
export class AppTableCellTemplate {
  readonly appTableCell = input.required<string>();

  constructor(readonly template: TemplateRef<TableCellContext<unknown>>) {}

  static ngTemplateContextGuard<T>(
    _directive: AppTableCellTemplate,
    context: unknown,
  ): context is TableCellContext<T> {
    return true;
  }
}
