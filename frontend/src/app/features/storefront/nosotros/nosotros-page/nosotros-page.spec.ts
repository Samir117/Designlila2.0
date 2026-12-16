import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { MensajeErrorService } from '../../../../core/api/mensaje-error.service';
import { BlogPublicoService } from '../../blog/services/blog-publico.service';
import { NosotrosPage } from './nosotros-page';

describe('NosotrosPage', () => {
  let component: NosotrosPage;
  let fixture: ComponentFixture<NosotrosPage>;
  const blogService = {
    listarPublicados: vi.fn(),
  };

  beforeEach(async () => {
    blogService.listarPublicados.mockReset().mockReturnValue(
      of([
        {
          id: 12,
          title: 'Nuevo artículo del taller',
          slug: 'nuevo-articulo-del-taller',
          excerpt: 'Una idea recién publicada.',
          category: 'Inspiración',
          tags: ['ideas'],
          cover_image: null,
          cover_image_alt: null,
          published_at: null,
          author: 'Design Lila',
        },
      ]),
    );

    await TestBed.configureTestingModule({
      imports: [NosotrosPage],
      providers: [
        provideRouter([]),
        { provide: BlogPublicoService, useValue: blogService },
        { provide: MensajeErrorService, useValue: { obtener: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(NosotrosPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra los artículos publicados desde el servicio de blogs', () => {
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(texto).toContain('Nuevo artículo del taller');
    expect(blogService.listarPublicados).toHaveBeenCalledOnce();
  });
});
