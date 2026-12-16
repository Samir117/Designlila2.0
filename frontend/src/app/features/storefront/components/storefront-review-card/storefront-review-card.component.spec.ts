import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StorefrontReviewCardComponent } from './storefront-review-card.component';

describe('StorefrontReviewCardComponent', () => {
  let fixture: ComponentFixture<StorefrontReviewCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StorefrontReviewCardComponent],
    }).compileComponents();
  });

  it('muestra la reseña, el autor, su tipo de cliente y la calificación', () => {
    fixture = TestBed.createComponent(StorefrontReviewCardComponent);
    fixture.componentRef.setInput('rating', 4);
    fixture.componentRef.setInput('review', 'Quedé encantada con mi termo.');
    fixture.componentRef.setInput('author', 'Valentina');
    fixture.componentRef.setInput('customerType', 'Cliente');
    fixture.componentRef.setInput('image', 'https://example.com/resena.jpg');
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('.storefront-review__text')?.textContent?.trim()).toBe(
      'Quedé encantada con mi termo.',
    );
    expect(element.textContent).toContain('Valentina');
    expect(element.textContent).toContain('Cliente');
    expect(element.querySelectorAll('.storefront-review__star')).toHaveLength(5);
    expect(
      Array.from(element.querySelectorAll('.storefront-review__star'), (star) =>
        star.textContent?.trim(),
      ),
    ).toEqual(['★', '★', '★', '★', '☆']);
    expect(element.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe(
      'Calificación: 4 de 5 estrellas',
    );
  });
});
