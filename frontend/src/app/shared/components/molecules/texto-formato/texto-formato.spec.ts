import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TextoFormato } from './texto-formato';

describe('TextoFormato', () => {
  let component: TextoFormato;
  let fixture: ComponentFixture<TextoFormato>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TextoFormato],
    }).compileComponents();

    fixture = TestBed.createComponent(TextoFormato);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
