import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { StorefrontLayoutComponent } from './storefront-layout.component';

describe('StorefrontLayoutComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StorefrontLayoutComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('includes the footer around the storefront route outlet', () => {
    const fixture = TestBed.createComponent(StorefrontLayoutComponent);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('router-outlet')).not.toBeNull();
    expect(element.querySelector('app-storefront-footer')).not.toBeNull();
  });
});
