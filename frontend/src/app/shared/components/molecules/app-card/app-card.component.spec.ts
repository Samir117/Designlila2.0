import { TestBed } from '@angular/core/testing';
import { AppCardComponent } from './app-card.component';

describe('AppCardComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppCardComponent],
    }).compileComponents();
  });

  it('accepts a visual variant and padding size', () => {
    const fixture = TestBed.createComponent(AppCardComponent);
    fixture.componentRef.setInput('variant', 'elevated');
    fixture.componentRef.setInput('padding', 'none');
    fixture.detectChanges();

    const card = (fixture.nativeElement as HTMLElement).querySelector('.app-card');
    expect(card?.classList.contains('app-card--elevated')).toBe(true);
    expect(card?.classList.contains('app-card--padding-none')).toBe(true);
  });

  it('applies custom dimensions and content layout', () => {
    const fixture = TestBed.createComponent(AppCardComponent);
    fixture.componentRef.setInput('width', '30%');
    fixture.componentRef.setInput('minHeight', '14rem');
    fixture.componentRef.setInput('layout', 'grid');
    fixture.componentRef.setInput('gridTemplateColumns', 'repeat(2, minmax(0, 1fr))');
    fixture.componentRef.setInput('gap', '1rem');
    fixture.componentRef.setInput('padding', '2rem');
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.style.getPropertyValue('--app-card-width')).toBe('30%');
    expect(host.style.getPropertyValue('--app-card-min-height')).toBe('14rem');
    expect(host.style.getPropertyValue('--app-card-layout')).toBe('grid');
    expect(host.style.getPropertyValue('--app-card-grid-template-columns')).toBe(
      'repeat(2, minmax(0, 1fr))',
    );
    expect(host.style.getPropertyValue('--app-card-gap')).toBe('1rem');
    expect(host.style.getPropertyValue('--app-card-custom-padding')).toBe('2rem');
  });
});
