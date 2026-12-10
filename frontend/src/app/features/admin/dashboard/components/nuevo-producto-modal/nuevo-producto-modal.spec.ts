import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NuevoProductoModal } from './nuevo-producto-modal';

describe('NuevoProductoModal', () => {
  let component: NuevoProductoModal;
  let fixture: ComponentFixture<NuevoProductoModal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NuevoProductoModal],
    }).compileComponents();

    fixture = TestBed.createComponent(NuevoProductoModal);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
