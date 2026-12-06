import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { provideDesignSystemIcons } from '../../../../shared/components/icon/icon';
import { AppNavbar } from './navbar';

describe('AppNavbar', () => {
  it('renders the storefront navigation and search', async () => {
    await TestBed.configureTestingModule({
      imports: [AppNavbar],
      providers: [provideRouter([]), provideDesignSystemIcons()],
    }).compileComponents();

    const fixture = TestBed.createComponent(AppNavbar);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('nav[aria-label="Navegación principal"]'),
    ).toBeTruthy();
    expect(fixture.nativeElement.querySelector('app-search')).toBeTruthy();
  });
});
