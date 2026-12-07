import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AppNavigationItemComponent } from './app-navigation-item.component';

@Component({
  standalone: true,
  template: '',
})
class TestPageComponent {}

describe('AppNavigationItemComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppNavigationItemComponent],
      providers: [
        provideRouter([
          { path: 'admin/dashboard', component: TestPageComponent },
        ]),
      ],
    }).compileComponents();
  });

  it('marks the matching route as the current page', async () => {
    const fixture = TestBed.createComponent(AppNavigationItemComponent);
    fixture.componentRef.setInput('label', 'Dashboard');
    fixture.componentRef.setInput('icon', 'layout-dashboard');
    fixture.componentRef.setInput('routerLink', '/admin/dashboard');
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/admin/dashboard');
    fixture.detectChanges();

    const link = (fixture.nativeElement as HTMLElement).querySelector('a');
    expect(link?.classList.contains('navigation-item--active')).toBe(true);
    expect(link?.getAttribute('aria-current')).toBe('page');
  });

  it('marks an item without a route as unavailable', () => {
    const fixture = TestBed.createComponent(AppNavigationItemComponent);
    fixture.componentRef.setInput('label', 'Gestionar Productos');
    fixture.componentRef.setInput('icon', 'layout-dashboard');
    fixture.detectChanges();

    const link = (fixture.nativeElement as HTMLElement).querySelector('a');
    expect(link?.getAttribute('aria-disabled')).toBe('true');
    expect(link?.getAttribute('tabindex')).toBe('-1');
  });
});
