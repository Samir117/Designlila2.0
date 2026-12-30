import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TextoFormatoComponent } from './texto-formato';

describe('TextoFormatoComponent', () => {
  let component: TextoFormatoComponent;
  let fixture: ComponentFixture<TextoFormatoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TextoFormatoComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TextoFormatoComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
