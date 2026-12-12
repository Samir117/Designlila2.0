import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CategoriasService } from '../../services/categorias.service';
import { ImagenService } from '../../services/imagen.service';
import { ProductosService } from '../../services/productos.service';
import { NuevoProductoModal } from './nuevo-producto-modal';

let originalShowModal: PropertyDescriptor | undefined;
let originalClose: PropertyDescriptor | undefined;

describe('NuevoProductoModal', () => {
  let component: NuevoProductoModal;
  let fixture: ComponentFixture<NuevoProductoModal>;

  beforeEach(async () => {
    originalShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
    originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.setAttribute('open', '');
      },
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.removeAttribute('open');
      },
    });

    await TestBed.configureTestingModule({
      imports: [NuevoProductoModal],
      providers: [
        {
          provide: CategoriasService,
          useValue: { listarActivas: vi.fn().mockReturnValue(of([])) },
        },
        { provide: ImagenService, useValue: { subirImagenes: vi.fn().mockReturnValue(of([])) } },
        { provide: ProductosService, useValue: { crearProducto: vi.fn().mockReturnValue(of({})) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(NuevoProductoModal);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  afterEach(() => {
    if (originalShowModal) {
      Object.defineProperty(HTMLDialogElement.prototype, 'showModal', originalShowModal);
    } else {
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
    }

    if (originalClose) {
      Object.defineProperty(HTMLDialogElement.prototype, 'close', originalClose);
    } else {
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
    }
  });

  it('creates', () => {
    expect(component).toBeTruthy();
  });

  it('shows the minimum stock field only while stock control is enabled', () => {
    const stockControl = fixture.nativeElement.querySelector(
      '.nuevo-producto__grid app-toggle .app-toggle__switch',
    ) as HTMLButtonElement;

    expect(fixture.nativeElement.querySelector('#product-minimum-stock')).not.toBeNull();
    stockControl.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#product-minimum-stock')).toBeNull();
    expect(stockControl.isConnected).toBe(true);

    stockControl.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#product-minimum-stock')).not.toBeNull();
  });
});
