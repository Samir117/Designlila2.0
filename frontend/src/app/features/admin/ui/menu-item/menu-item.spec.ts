import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { provideDesignSystemIcons } from '../../../../shared/components/icon/icon';
import { AppMenuItem } from './menu-item';

describe('AppMenuItem', () => {
  it('emits its section when selected and exposes its pressed state', async () => {
    await TestBed.configureTestingModule({
      imports: [AppMenuItem],
      providers: [provideDesignSystemIcons()],
    }).compileComponents();
    const fixture = TestBed.createComponent(AppMenuItem);
    fixture.componentRef.setInput('section', 'dashboard');
    fixture.componentRef.setInput('iconName', 'layout-dashboard');
    fixture.componentRef.setInput('label', 'Dashboard');
    fixture.componentRef.setInput('selected', true);
    const selected: string[] = [];
    fixture.componentInstance.select.subscribe((section) => selected.push(section));
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(button.getAttribute('aria-pressed')).toBe('true');
    button.click();
    expect(selected).toEqual(['dashboard']);
  });
});
