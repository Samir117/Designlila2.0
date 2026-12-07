import { TestBed } from '@angular/core/testing';
import { AppPageHeaderComponent } from './app-page-header.component';

describe('AppPageHeaderComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppPageHeaderComponent],
    }).compileComponents();
  });

  it('renders the title, eyebrow, and description', () => {
    const fixture = TestBed.createComponent(AppPageHeaderComponent);
    fixture.componentRef.setInput('title', 'Dashboard');
    fixture.componentRef.setInput('eyebrow', 'Administración');
    fixture.componentRef.setInput('description', 'Resumen de actividad');
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('h1')?.textContent?.trim()).toBe('Dashboard');
    expect(host.querySelector('.page-header__eyebrow')?.textContent?.trim()).toBe('Administración');
    expect(host.querySelector('.page-header__description')?.textContent?.trim()).toBe(
      'Resumen de actividad',
    );
  });

  it('omits an empty eyebrow and description', () => {
    const fixture = TestBed.createComponent(AppPageHeaderComponent);
    fixture.componentRef.setInput('title', 'Dashboard');
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('h1')?.textContent?.trim()).toBe('Dashboard');
    expect(host.querySelector('.page-header__eyebrow')).toBeNull();
    expect(host.querySelector('.page-header__description')).toBeNull();
  });
});
