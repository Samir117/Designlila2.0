import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-table',
  standalone: true,
  templateUrl: './app-table.component.html',
  styleUrl: './app-table.component.scss',
})
export class AppTableComponent {
  readonly columns = input.required<readonly string[]>();
  readonly withCount = input(false);
  readonly pageChange = output<number>();
}
