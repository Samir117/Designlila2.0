import { Component, input, ViewEncapsulation } from '@angular/core';

@Component({
  selector: 'app-table',
  standalone: true,
  template: `
    <div class="dl-table-scroll" role="region" tabindex="0" [attr.aria-label]="caption()">
      <table class="dl-table">
        <caption class="dl-table__caption">{{ caption() }}</caption>
        <thead>
          <tr>
            @for (column of columns(); track $index) {
              <th scope="col">{{ column }}</th>
            }
          </tr>
        </thead>
        <ng-content select="tbody" />
        <ng-content select="tfoot" />
      </table>
    </div>
  `,
  styleUrl: './app-table.css',
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'dl-table-host',
  },
})
export class AppTable {
  readonly caption = input.required<string>();
  readonly columns = input.required<readonly string[]>();
}
