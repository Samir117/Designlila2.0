import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { FeedbackPanel } from './feedback-panel/feedback-panel';
import { AppPageHeader } from './page-header/page-header';
import { AppSearch } from './search/search';
import { provideDesignSystemIcons } from './icon/icon';

describe('AppPageHeader', () => {
  it('renders the required title and optional supporting text', async () => {
    await TestBed.configureTestingModule({ imports: [AppPageHeader] }).compileComponents();
    const fixture = TestBed.createComponent(AppPageHeader);
    fixture.componentRef.setInput('title', 'Detalles para celebrar');
    fixture.componentRef.setInput('eyebrow', 'Papelería creativa');
    fixture.componentRef.setInput('description', 'Piezas personalizadas.');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain(
      'Detalles para celebrar',
    );
    expect(fixture.nativeElement.textContent).toContain('Papelería creativa');
    expect(fixture.nativeElement.textContent).toContain('Piezas personalizadas.');
  });
});

describe('AppSearch', () => {
  it('emits the trimmed query when Enter is pressed', async () => {
    await TestBed.configureTestingModule({
      imports: [AppSearch],
      providers: [provideDesignSystemIcons()],
    }).compileComponents();
    const fixture = TestBed.createComponent(AppSearch);
    const queries: string[] = [];
    fixture.componentInstance.search.subscribe((query) => queries.push(query));
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.value = '  libreta  ';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

    expect(fixture.componentInstance.value()).toBe('  libreta  ');
    expect(queries).toEqual(['libreta']);
  });
});

describe('FeedbackPanel', () => {
  it('announces errors assertively', async () => {
    await TestBed.configureTestingModule({ imports: [FeedbackPanel] }).compileComponents();
    const fixture = TestBed.createComponent(FeedbackPanel);
    fixture.componentRef.setInput('title', 'No se pudo cargar');
    fixture.componentRef.setInput('tone', 'error');
    fixture.detectChanges();

    const section = fixture.nativeElement.querySelector('section') as HTMLElement;
    expect(section.getAttribute('role')).toBe('alert');
    expect(section.getAttribute('aria-live')).toBe('assertive');
  });
});
