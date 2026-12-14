import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { StorefrontNavbarComponent } from './storefront-navbar.component';

describe('StorefrontNavbarComponent', () => {
  let fixture: ComponentFixture<StorefrontNavbarComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StorefrontNavbarComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('enlaza el elemento Categorías con la página de todas las categorías', () => {
    fixture = TestBed.createComponent(StorefrontNavbarComponent);
    fixture.detectChanges();

    const categoryLink = fixture.nativeElement.querySelector(
      '.nav-links a[routerLink="/categorias"]',
    ) as HTMLAnchorElement;

    expect(categoryLink.getAttribute('href')).toBe('/categorias');
  });
});
