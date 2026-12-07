import { TestBed } from '@angular/core/testing';
import { AppNavigationItemComponent } from './app-navigation-item.component';

describe('AppNavigationItemComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppNavigationItemComponent],
    }).compileComponents();
  });

  it('marks an active item and emits when selected', () => {
    const fixture = TestBed.createComponent(AppNavigationItemComponent);
    fixture.componentRef.setInput('label', 'Dashboard');
    fixture.componentRef.setInput('icon', 'layout-dashboard');
    fixture.componentRef.setInput('active', true);
    fixture.detectChanges();

    let activated = false;
    fixture.componentInstance.activate.subscribe(() => {
      activated = true;
    });

    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button',
    );
    expect(button?.classList.contains('navigation-item--active')).toBe(true);
    expect(button?.getAttribute('aria-current')).toBe('page');
    button?.click();

    expect(activated).toBe(true);
  });
});
