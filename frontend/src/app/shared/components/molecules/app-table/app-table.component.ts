import { Component, input, output } from '@angular/core';
import { AppBadgeComponent } from '../../atoms/app-badge/app-badge.component';
import type { AppBadgeVariant } from '../../atoms/app-badge/app-badge.component';
import { AppIconComponent } from '../../atoms/app-icon/app-icon.component';
import type { AppIconName } from '../../atoms/app-icon/app-icon.component';

export type AppTableValue = string | number | null;
export type AppTableRow = Readonly<Record<string, AppTableValue>>;
export type AppTableAlignment = 'start' | 'center' | 'end';

export interface AppTableStatus {
  label: string;
  variant: AppBadgeVariant;
}

export interface AppTableColumn {
  key: string;
  label: string;
  align?: AppTableAlignment;
  statusMap?: Readonly<Record<string, AppTableStatus>>;
}

export interface AppTableAction {
  id: string;
  label: string;
  icon: AppIconName;
}

export interface AppTableActionEvent {
  actionId: string;
  row: AppTableRow;
}

@Component({
  selector: 'app-table',
  standalone: true,
  imports: [AppBadgeComponent, AppIconComponent],
  templateUrl: './app-table.component.html',
  styleUrl: './app-table.component.scss',
})
export class AppTableComponent {
  readonly columns = input.required<readonly AppTableColumn[]>();
  readonly rows = input<readonly AppTableRow[]>([]);
  readonly actions = input<readonly AppTableAction[]>([]);
  readonly caption = input<string | null>(null);
  readonly ariaLabel = input('Tabla de datos');
  readonly emptyMessage = input('No hay datos para mostrar.');
  readonly rowKey = input('id');
  readonly rowLabelKey = input<string | null>(null);
  readonly actionClick = output<AppTableActionEvent>();

  protected cellText(row: AppTableRow, key: string): string {
    const value = row[key];
    return value === null || value === undefined ? '—' : String(value);
  }

  protected statusFor(
    row: AppTableRow,
    column: AppTableColumn,
  ): AppTableStatus | null {
    if (!column.statusMap) {
      return null;
    }

    const value = row[column.key];
    if (typeof value !== 'string') {
      return null;
    }

    return column.statusMap[value] ?? { label: value, variant: 'neutral' };
  }

  protected trackRow(index: number, row: AppTableRow): string | number {
    const key = row[this.rowKey()];
    return typeof key === 'string' || typeof key === 'number' ? key : index;
  }

  protected actionAriaLabel(
    action: AppTableAction,
    row: AppTableRow,
    index: number,
  ): string {
    const rowLabelKey = this.rowLabelKey();
    const rowLabel = rowLabelKey
      ? this.cellText(row, rowLabelKey)
      : `fila ${index + 1}`;

    return `${action.label} ${rowLabel}`;
  }

  protected emitAction(action: AppTableAction, row: AppTableRow): void {
    this.actionClick.emit({ actionId: action.id, row });
  }
}
