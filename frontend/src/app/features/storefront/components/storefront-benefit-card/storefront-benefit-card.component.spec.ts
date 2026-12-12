import { By } from '@angular/platform-browser';
import { TestBed } from '@angular/core/testing';
import { AppIconComponent } from '../../../../shared/components/atoms/app-icon/app-icon.component';
import { StorefrontBenefitCardComponent } from './storefront-benefit-card.component';

describe('StorefrontBenefitCardComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StorefrontBenefitCardComponent],
    }).compileComponents();
  });

  it('renders the provided icon, title, and description', () => {
    const fixture = TestBed.createComponent(StorefrontBenefitCardComponent);
    fixture.componentRef.setInput('icon', 'palette');
    fixture.componentRef.setInput('title', 'Personalización real');
    fixture.componentRef.setInput(
      'description',
      'Elige color, nombre y diseño.',
    );
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const icon = fixture.debugElement.query(
      By.directive(AppIconComponent),
    ).componentInstance as AppIconComponent;

    expect(icon.name()).toBe('palette');
    expect(element.querySelector('h3')?.textContent?.trim()).toBe(
      'Personalización real',
    );
    expect(element.querySelector('p')?.textContent?.trim()).toBe(
      'Elige color, nombre y diseño.',
    );
  });
});
