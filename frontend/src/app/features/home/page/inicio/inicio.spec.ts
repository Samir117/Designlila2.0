import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Inicio } from './inicio';
import { CatalogApi } from '../../../catalog/data-access/catalog-api.service';

describe('Inicio', () => {
  let component: Inicio;
  let fixture: ComponentFixture<Inicio>;

  beforeEach(async () => {
    const getCategories = vi.fn<CatalogApi['getCategories']>().mockReturnValue(of([]));
    await TestBed.configureTestingModule({
      imports: [Inicio],
      providers: [{ provide: CatalogApi, useValue: { getCategories } }],
    }).compileComponents();

    fixture = TestBed.createComponent(Inicio);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
