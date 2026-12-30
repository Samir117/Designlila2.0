import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { CategoriasPublicasService } from '../../services/categorias-publicas.service';
import { CategoriesPage } from './categories-page.page';

describe('CategoriesPage', () => {
  let fixture: ComponentFixture<CategoriesPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CategoriesPage],
      providers: [
        provideRouter([]),
        {
          provide: CategoriasPublicasService,
          useValue: { listarActivas: vi.fn().mockReturnValue(of([])) },
        },
        { provide: MensajeErrorService, useValue: { obtener: vi.fn() } },
      ],
    }).compileComponents();
  });

  it('muestra la página de categorías y el listado reutilizable', () => {
    fixture = TestBed.createComponent(CategoriesPage);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-page-header')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('app-category-grid')).not.toBeNull();
  });
});
