import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { MensajeErrorService } from '../../../../core/api/mensaje-error.service';
import { CategoriasPublicasService } from '../../categories/services/categorias-publicas.service';
import type { ProductoPublico } from '../../products/modelos/producto-publico.models';
import { ProductosPublicosService } from '../../products/services/productos-publicos.service';
import { DEFAULT_HOME_BANNER } from '../../../../core/config/home-banner.models';
import { HomeBannerService } from '../services/home-banner.service';
import { HomePage } from './home-page.page';

describe('HomePage', () => {
  let fixture: ComponentFixture<HomePage>;
  const producto: ProductoPublico = {
    id: 1,
    sku: 'AGENDA-01',
    nombre: 'Agenda personalizada',
    slug: 'agenda-personalizada',
    descripcion: null,
    descripcion_corta: null,
    precio: '45000.00',
    precio_oferta: null,
    destacado: 1,
    imagen: 'https://example.com/agenda.jpg',
  };
  const productosPublicos = {
    listarDestacados: vi.fn(),
    listarParaGaleria: vi.fn(),
  };
  const categoriasPublicas = {
    listarActivas: vi.fn(),
  };
  const mensajeError = {
    obtener: vi.fn(),
  };
  const homeBannerService = {
    cargar: vi.fn(),
  };

  beforeEach(async () => {
    productosPublicos.listarDestacados.mockReset().mockReturnValue(of([producto]));
    productosPublicos.listarParaGaleria.mockReset().mockReturnValue(of([]));
    categoriasPublicas.listarActivas.mockReset().mockReturnValue(of([]));
    mensajeError.obtener.mockReset().mockReturnValue('No se pudieron cargar los datos.');
    homeBannerService.cargar.mockReset().mockReturnValue(of(null));

    await TestBed.configureTestingModule({
      imports: [HomePage],
      providers: [
        provideRouter([]),
        { provide: ProductosPublicosService, useValue: productosPublicos },
        { provide: CategoriasPublicasService, useValue: categoriasPublicas },
        { provide: MensajeErrorService, useValue: mensajeError },
        { provide: HomeBannerService, useValue: homeBannerService },
      ],
    }).compileComponents();
  });

  it('navega al slug del producto al activar "Ver producto"', () => {
    fixture = TestBed.createComponent(HomePage);
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector(
      '.featured-product__action button',
    ) as HTMLButtonElement;
    button.click();

    expect(navigate).toHaveBeenCalledWith(['/productos', producto.slug]);
  });

  it('aplica metadatos SEO y sociales para la portada', () => {
    const page = TestBed.runInInjectionContext(() => new HomePage());
    page.ngOnInit();

    expect(TestBed.inject(Title).getTitle()).toBe(
      'Regalos personalizados y papelería creativa | Design Lila',
    );
    expect(TestBed.inject(Meta).getTag('name="description"')?.content).toContain(
      'enviamos a toda Colombia',
    );
    expect(TestBed.inject(Meta).getTag('property="og:image"')?.content).toContain(
      'res.cloudinary.com',
    );
    expect(TestBed.inject(Meta).getTag('name="twitter:card"')?.content).toBe(
      'summary_large_image',
    );
  });

  it('muestra solo la imagen cuando el contenido del banner está desactivado', () => {
    homeBannerService.cargar.mockReturnValue(
      of({
        ...DEFAULT_HOME_BANNER,
        show_content: false,
        title: '',
        description: '',
      }),
    );

    fixture = TestBed.createComponent(HomePage);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.hero-banner__content')).toBeNull();
    const image = fixture.nativeElement.querySelector('.hero-banner__art') as HTMLImageElement;
    expect(image.getAttribute('src')).toBe(DEFAULT_HOME_BANNER.image_url);
    expect(image.getAttribute('alt')).toBe(DEFAULT_HOME_BANNER.image_alt);
  });
});
