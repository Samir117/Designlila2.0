import { TestBed } from '@angular/core/testing';
import { AppIconComponent } from './app-icon.component';

describe('AppIconComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppIconComponent],
    }).compileComponents();
  });

  it('requests the named CDN icon and applies the requested size', () => {
    const fixture = TestBed.createComponent(AppIconComponent);
    fixture.componentRef.setInput('name', 'plus');
    fixture.componentRef.setInput('size', '18');
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const image = host.querySelector<HTMLImageElement>('.app-icon__preload');
    expect(image?.getAttribute('src')).toBe(
      'https://cdn.jsdelivr.net/npm/lucide-static@1.88.0/icons/plus.svg',
    );
    expect(image?.hasAttribute('hidden')).toBe(false);
    expect(host.querySelector('.app-icon__container')?.getAttribute('style')).toContain(
      'width: 18px',
    );

    image?.dispatchEvent(new Event('load'));
    fixture.detectChanges();
    expect(host.querySelector('.app-icon__mask')).not.toBeNull();
  });
});
