import { TestBed } from '@angular/core/testing';
import { AppSkeletonComponent } from './app-skeleton.component';

describe('AppSkeletonComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppSkeletonComponent],
    }).compileComponents();
  });

  it('renders the selected shape and an accessible loading status', () => {
    const fixture = TestBed.createComponent(AppSkeletonComponent);
    fixture.componentRef.setInput('shape', 'rectangle');
    fixture.componentRef.setInput('label', 'Cargando categorías');
    fixture.componentRef.setInput('height', '8rem');
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;

    expect(
      element.querySelector('.app-skeleton__shape--rectangle'),
    ).not.toBeNull();
    expect(element.querySelector('[role="status"]')?.textContent?.trim()).toBe(
      'Cargando categorías',
    );
    expect(element.querySelector('.app-skeleton__shape')?.getAttribute('aria-hidden')).toBe('true');
  });
});
