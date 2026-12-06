import { Component, computed, input, numberAttribute, output } from '@angular/core';
import { AppButton } from '../button/button';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [AppButton],
  templateUrl: './pagination.html',
  styleUrl: './pagination.scss',
})
export class AppPagination {
  readonly currentPage = input(1, { transform: numberAttribute });
  readonly totalPages = input(1, { transform: numberAttribute });
  readonly pageSize = input(10, { transform: numberAttribute });
  readonly totalItems = input(0, { transform: numberAttribute });
  readonly pageSizeOptions = input<readonly number[]>([10, 25, 50, 100]);

  readonly pageChange = output<number>();
  readonly pageSizeChange = output<number>();

  protected readonly normalizedTotalPages = computed(() =>
    Math.max(1, this.toPositiveInteger(this.totalPages(), 1)),
  );
  protected readonly normalizedCurrentPage = computed(() =>
    Math.min(this.normalizedTotalPages(), this.toPositiveInteger(this.currentPage(), 1)),
  );
  protected readonly normalizedPageSize = computed(() =>
    this.toPositiveInteger(this.pageSize(), 10),
  );
  protected readonly normalizedTotalItems = computed(() =>
    Number.isFinite(this.totalItems()) ? Math.max(0, Math.floor(this.totalItems())) : 0,
  );
  protected readonly rangeStart = computed(() =>
    this.normalizedTotalItems() === 0
      ? 0
      : (this.normalizedCurrentPage() - 1) * this.normalizedPageSize() + 1,
  );
  protected readonly rangeEnd = computed(() =>
    Math.min(this.normalizedCurrentPage() * this.normalizedPageSize(), this.normalizedTotalItems()),
  );
  protected readonly selectablePageSizes = computed(() => {
    const sizes = new Set(
      this.pageSizeOptions().filter((size) => Number.isInteger(size) && size > 0),
    );
    sizes.add(this.normalizedPageSize());
    return [...sizes].sort((a, b) => a - b);
  });

  protected changePage(page: number): void {
    const nextPage = Math.min(
      this.normalizedTotalPages(),
      Math.max(1, this.toPositiveInteger(page, 1)),
    );
    if (nextPage !== this.normalizedCurrentPage()) {
      this.pageChange.emit(nextPage);
    }
  }

  protected changePageSize(event: Event): void {
    const target = event.currentTarget;
    if (!(target instanceof HTMLSelectElement)) return;

    const pageSize = Number(target.value);
    if (!this.selectablePageSizes().includes(pageSize)) return;
    if (pageSize !== this.normalizedPageSize()) {
      this.pageSizeChange.emit(pageSize);
    }
  }

  private toPositiveInteger(value: number, fallback: number): number {
    return Number.isInteger(value) && value > 0 ? value : fallback;
  }
}
