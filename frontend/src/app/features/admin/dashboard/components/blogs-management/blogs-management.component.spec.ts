import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { AppAlertService } from '../../../../../shared/services/app-alert.service';
import { BlogAdminService } from '../../services/blog-admin.service';
import { ImagenService } from '../../services/imagen.service';
import { BlogsManagementComponent } from './blogs-management.component';

describe('BlogsManagementComponent', () => {
  let fixture: ComponentFixture<BlogsManagementComponent>;
  const blogService = {
    listar: vi.fn(),
    obtener: vi.fn(),
    crear: vi.fn(),
    actualizar: vi.fn(),
  };

  beforeEach(async () => {
    blogService.listar.mockReset().mockReturnValue(
      of({
        items: [
          {
            id: 8,
            title: 'Ideas hechas a mano',
            slug: 'ideas-hechas-a-mano',
            excerpt: 'Regalos para cada ocasión.',
            category: 'Inspiración',
            tags: [],
            cover_image: null,
            cover_image_alt: null,
            status: 'publicado',
            published_at: null,
            created_at: '2026-12-10T10:00:00-05:00',
            updated_at: '2026-12-10T10:00:00-05:00',
            author: 'Design Lila',
          },
        ],
        pagination: { page: 1, per_page: 10, total: 1 },
      }),
    );
    blogService.crear.mockReset().mockReturnValue(of({}));
    blogService.actualizar.mockReset().mockReturnValue(of({}));

    await TestBed.configureTestingModule({
      imports: [BlogsManagementComponent],
      providers: [
        provideRouter([]),
        { provide: BlogAdminService, useValue: blogService },
        { provide: ImagenService, useValue: { subirImagenes: vi.fn() } },
        { provide: MensajeErrorService, useValue: { obtener: vi.fn() } },
        { provide: AppAlertService, useValue: { success: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(BlogsManagementComponent);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('carga y muestra los artículos y su estado', () => {
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Ideas hechas a mano');
    expect(texto).toContain('Publicado');
    expect(blogService.listar).toHaveBeenLastCalledWith(1, 10, '', '');
  });

  it('crea y cierra el editor al guardar un artículo válido con sus datos SEO', async () => {
    (fixture.nativeElement as HTMLElement)
      .querySelector('app-button')
      ?.dispatchEvent(new Event('click', { bubbles: true }));
    fixture.detectChanges();

    actualizarCampo('#blog-title', 'Ideas para un regalo');
    actualizarCampo('#blog-excerpt', 'Detalles hechos con intención.');
    actualizarCampo('#blog-content', 'Un texto completo para el artículo.');
    actualizarCampo('#blog-status', 'publicado');
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement)
      .querySelector('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(blogService.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Ideas para un regalo',
        slug: 'ideas-para-un-regalo',
        excerpt: 'Detalles hechos con intención.',
        content: 'Un texto completo para el artículo.',
        status: 'publicado',
        meta_title: 'Ideas para un regalo',
        meta_description: 'Detalles hechos con intención.',
      }),
    );
    expect((fixture.nativeElement as HTMLElement).querySelector('form')).toBeNull();
  });

  function actualizarCampo(selector: string, value: string): void {
    const control = (fixture.nativeElement as HTMLElement).querySelector<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >(selector);
    if (!control) throw new Error(`No se encontró el campo ${selector}.`);
    control.value = value;
    control.dispatchEvent(new Event('input', { bubbles: true }));
    control.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
  }
});
