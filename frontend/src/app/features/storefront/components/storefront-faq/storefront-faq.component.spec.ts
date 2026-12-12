import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  StorefrontFaqComponent,
  type StorefrontFaqItem,
} from './storefront-faq.component';

describe('StorefrontFaqComponent', () => {
  let fixture: ComponentFixture<StorefrontFaqComponent>;
  const items: readonly StorefrontFaqItem[] = [
    {
      id: 'products',
      question: '¿Qué productos ofrece Design Lila?',
      answer: 'Agendas, libretas, mugs y termos personalizados.',
    },
    {
      id: 'shipping',
      question: '¿Realizan envíos?',
      answer: 'Sí, despachamos a toda Colombia.',
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StorefrontFaqComponent],
    }).compileComponents();
  });

  it('muestra las preguntas y respuestas recibidas, inicialmente expandidas', () => {
    fixture = TestBed.createComponent(StorefrontFaqComponent);
    fixture.componentRef.setInput('items', items);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const entries = element.querySelectorAll('details');

    expect(entries).toHaveLength(2);
    expect(element.textContent).toContain('¿Qué productos ofrece Design Lila?');
    expect(element.textContent).toContain('Agendas, libretas, mugs y termos personalizados.');
    expect(element.textContent).toContain('¿Realizan envíos?');
    expect(Array.from(entries).every((entry) => entry.open)).toBe(true);
  });

  it('permite contraer y volver a expandir una respuesta', () => {
    fixture = TestBed.createComponent(StorefrontFaqComponent);
    fixture.componentRef.setInput('items', items);
    fixture.detectChanges();

    const entry = fixture.nativeElement.querySelector('details') as HTMLDetailsElement;
    const question = entry.querySelector('summary') as HTMLElement;

    question.click();
    expect(entry.open).toBe(false);

    question.click();
    expect(entry.open).toBe(true);
  });
});
