import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CategoriaManagement } from './categoria-management';

describe('CategoriaManagement', () => {
  let component: CategoriaManagement;
  let fixture: ComponentFixture<CategoriaManagement>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CategoriaManagement],
    }).compileComponents();

    fixture = TestBed.createComponent(CategoriaManagement);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
