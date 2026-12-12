import { Component, computed, input, output } from '@angular/core';

type PageItem = number | 'ellipsis';

@Component({
  selector: 'app-pagination',
  standalone: true,
  templateUrl: './app-pagination.component.html',
  styleUrl: './app-pagination.component.scss',
})
export class AppPaginationComponent {
  readonly currentPage = input(1);
  readonly totalPages = input(0);
  readonly ariaLabel = input('Paginación');
  readonly pageChange = output<number>();

  protected readonly lastPage = computed(() => this.pageCount());
  protected readonly activePage = computed(() => {
    const total = this.pageCount();
    const requestedPage = Math.floor(this.currentPage());
    const current = Number.isFinite(requestedPage) ? requestedPage : 1;

    return total === 0 ? 0 : Math.min(total, Math.max(1, current));
  });

  protected readonly pageItems = computed<PageItem[]>(() => {
    const total = this.pageCount();
    const current = this.activePage();

    if (total <= 7) {
      return Array.from({ length: total }, (_, index) => index + 1);
    }

    if (current <= 4) {
      return [1, 2, 3, 4, 5, 6, 'ellipsis', total];
    }

    if (current >= total - 3) {
      return [1, 'ellipsis', total - 5, total - 4, total - 3, total - 2, total - 1, total];
    }

    return [1, 'ellipsis', current - 1, current, current + 1, 'ellipsis', total];
  });

  protected selectPage(page: number): void {
    if (page >= 1 && page <= this.pageCount() && page !== this.activePage()) {
      this.pageChange.emit(page);
    }
  }

  protected movePage(offset: -1 | 1): void {
    this.selectPage(this.activePage() + offset);
  }

  private pageCount(): number {
    const total = Math.floor(this.totalPages());
    return Number.isFinite(total) ? Math.max(0, total) : 0;
  }
}
