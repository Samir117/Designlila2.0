import { TestBed } from '@angular/core/testing';
import { AppPaginationComponent } from './app-pagination.component';

describe('AppPaginationComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppPaginationComponent],
    }).compileComponents();
  });

  it('renders nearby pages and ellipses for a long range', () => {
    const fixture = TestBed.createComponent(AppPaginationComponent);
    fixture.componentRef.setInput('currentPage', 5);
    fixture.componentRef.setInput('totalPages', 10);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const pageButtons = host.querySelectorAll('.pagination__page') as NodeListOf<HTMLButtonElement>;
    const pageLabels = Array.from(pageButtons, (button) => button.textContent?.trim());

    expect(pageLabels).toEqual(['1', '4', '5', '6', '10']);
    expect(host.querySelectorAll('.pagination__ellipsis')).toHaveLength(2);
  });

  it('renders the first six pages before the ellipsis at the start of a long range', () => {
    const fixture = TestBed.createComponent(AppPaginationComponent);
    fixture.componentRef.setInput('currentPage', 1);
    fixture.componentRef.setInput('totalPages', 10);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const pageButtons = host.querySelectorAll('.pagination__page') as NodeListOf<HTMLButtonElement>;
    const pageLabels = Array.from(pageButtons, (button) => button.textContent?.trim());

    expect(pageLabels).toEqual(['1', '2', '3', '4', '5', '6', '10']);
    expect(host.querySelectorAll('.pagination__ellipsis')).toHaveLength(1);
    expect(pageButtons[0].getAttribute('aria-current')).toBe('page');
  });

  it('does not render pagination when there are no pages', () => {
    const fixture = TestBed.createComponent(AppPaginationComponent);
    fixture.componentRef.setInput('totalPages', 0);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('nav')).toBeNull();
  });

  it('emits the adjacent page when next is selected', () => {
    const fixture = TestBed.createComponent(AppPaginationComponent);
    fixture.componentRef.setInput('currentPage', 2);
    fixture.componentRef.setInput('totalPages', 4);
    fixture.detectChanges();

    let selectedPage: number | undefined;
    fixture.componentInstance.pageChange.subscribe((page) => {
      selectedPage = page;
    });

    const host = fixture.nativeElement as HTMLElement;
    const nextButton = host.querySelector<HTMLButtonElement>('[aria-label="Página siguiente"]');
    if (!nextButton) {
      throw new Error('The next-page button was not rendered.');
    }
    nextButton.click();

    expect(selectedPage).toBe(3);
  });
});
