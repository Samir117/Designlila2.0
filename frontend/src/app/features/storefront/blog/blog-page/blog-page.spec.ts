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
    blogService.listarPublicados.mockReset().mockReturnValue(
      of([
        {
          id: 12,
          title: 'Ideas recién publicadas',
          slug: 'ideas-recien-publicadas',
          excerpt: 'Inspiración desde el taller.',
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

  it('muestra los artículos publicados en una cuadrícula regular', () => {
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    const featuredCard = (fixture.nativeElement as HTMLElement).querySelector(
      '.blog-card--featured',
    );

    expect(texto).toContain('Ideas para regalar con intención.');
    expect(texto).toContain('Ideas recién publicadas');
    expect(featuredCard).toBeNull();
    expect(blogService.listarPublicados).toHaveBeenCalledOnce();
  });
});
