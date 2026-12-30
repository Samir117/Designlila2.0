import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EditorTextoComponent } from './editor-texto';

describe('EditorTextoComponent', () => {
  let component: EditorTextoComponent;
  let fixture: ComponentFixture<EditorTextoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditorTextoComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(EditorTextoComponent);
    fixture.componentRef.setInput('inputId', 'editor-texto-test');
    fixture.detectChanges();
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
