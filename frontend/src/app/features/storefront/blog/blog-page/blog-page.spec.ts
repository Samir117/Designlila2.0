import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { MensajeErrorService } from '../../../../core/api/mensaje-error.service';
import { BlogPublicoService } from '../services/blog-publico.service';
import { BlogPage } from './blog-page';

describe('BlogPage', () => {
  let component: BlogPage;
  let fixture: ComponentFixture<BlogPage>;
  const blogService = {
    listarPublicados: vi.fn(),
  };

  beforeEach(async () => {
    blogService.listarPublicados.mockReset().mockReturnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [BlogPage],
      providers: [
        provideRouter([]),
        { provide: BlogPublicoService, useValue: blogService },
        { provide: MensajeErrorService, useValue: { obtener: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(BlogPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra la portada editorial y conecta el listado publicado', () => {
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(texto).toContain('Ideas para regalar con intención.');
    expect(texto).toContain('Aún no hay artículos publicados.');
    expect(blogService.listarPublicados).toHaveBeenCalledOnce();
  });
});
