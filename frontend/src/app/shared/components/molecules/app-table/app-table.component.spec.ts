import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AppTableComponent } from './app-table.component';

@Component({
  standalone: true,
  imports: [AppTableComponent],
  template: `
    <app-table [columns]="columns" [withCount]="true">
      <tr>
        <td>1</td>
        <td>DL-1052</td>
        <td>Mariana López</td>
      </tr>
    </app-table>
  `,
})
class ProjectedTableHostComponent {
  readonly columns = ['Referencia', 'Cliente'];
}

describe('AppTableComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppTableComponent, ProjectedTableHostComponent],
    }).compileComponents();
  });

  it('renders the provided column names and projected rows', () => {
    const fixture = TestBed.createComponent(ProjectedTableHostComponent);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(
      Array.from(host.querySelectorAll('thead th'), (cell) => cell.textContent?.trim()),
    ).toEqual(['#', 'Referencia', 'Cliente']);
    expect(host.querySelector('tbody')?.textContent).toContain('DL-1052');
    expect(host.querySelector('tbody')?.textContent).toContain('Mariana López');
  });

  it('omits the count column by default', () => {
    const fixture = TestBed.createComponent(AppTableComponent);
    fixture.componentRef.setInput('columns', ['Referencia', 'Cliente']);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('thead')?.textContent).toContain('Referencia');
    expect(host.querySelector('thead th')).not.toBeNull();
    expect(host.querySelector('thead')?.textContent).not.toContain('#');
  });
});
