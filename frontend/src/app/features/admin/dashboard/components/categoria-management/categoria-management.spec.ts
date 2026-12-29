import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AppAlertService } from '../../../../../shared/services/app-alert.service';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { CategoriasService } from '../../services/categorias.service';
import type { CategoriaGuardada } from '../../modelos/categoria.models';

import { CategoriaManagement } from './categoria-management';

describe('CategoriaManagement', () => {
  let component: CategoriaManagement;
  let fixture: ComponentFixture<CategoriaManagement>;
  let categoriasApi: {
    listarCategorias: ReturnType<typeof vi.fn>;
    crear: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    categoriasApi = {
      listarCategorias: vi.fn().mockReturnValue(of([categoriaPadre])),
      crear: vi.fn().mockReturnValue(of(categoriaHija)),
    };
    await TestBed.configureTestingModule({
      imports: [CategoriaManagement],
      providers: [
        { provide: CategoriasService, useValue: categoriasApi },
        { provide: MensajeErrorService, useValue: { obtener: vi.fn() } },
        { provide: AppAlertService, useValue: { success: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CategoriaManagement);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra errores cuando falta el título o la descripción meta obligatoria', () => {
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#meta_title-error')?.textContent).toContain(
      'Titulo meta es obligatorio.',
    );
    expect(fixture.nativeElement.querySelector('#meta_description-error')?.textContent).toContain(
      'Meta Descripción es obligatorio.',
    );
    expect(categoriasApi.crear).not.toHaveBeenCalled();
  });

  it('envía la categoría padre seleccionada al crear una subcategoría', () => {
    fixture.detectChanges();
    const campos: Record<string, string> = {
      nombre: 'Agendas escolares',
      slug: 'agendas-escolares',
      meta_title: 'Agendas escolares | Design Lila',
      meta_description: 'Agendas para uso escolar.',
    };
    for (const [id, value] of Object.entries(campos)) {
      const input = Array.from(
        fixture.nativeElement.querySelectorAll('input') as NodeListOf<HTMLInputElement>,
      ).find((element) => element.id === id) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    const parentSelect = fixture.nativeElement.querySelector(
      'app-select select',
    ) as HTMLSelectElement;
    expect(Array.from(parentSelect.options).some((option) => option.value === '1')).toBe(true);
    parentSelect.value = '1';
    parentSelect.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(categoriasApi.crear).toHaveBeenCalledWith({
      name: 'Agendas escolares',
      slug: 'agendas-escolares',
      description: null,
      image: null,
      meta_title: 'Agendas escolares | Design Lila',
      meta_description: 'Agendas para uso escolar.',
      parent_id: 1,
    });
  });
});

const categoriaPadre: CategoriaGuardada = {
  id: 1,
  categoria_padre_id: null,
  nombre: 'Agendas',
  slug: 'agendas',
  descripcion: null,
  imagen: null,
  meta_title: 'Agendas | Design Lila',
  meta_description: 'Agendas personalizadas.',
  estado: 1,
  orden: 0,
};

const categoriaHija: CategoriaGuardada = {
  ...categoriaPadre,
  id: 2,
  categoria_padre_id: 1,
  nombre: 'Agendas escolares',
  slug: 'agendas-escolares',
};
