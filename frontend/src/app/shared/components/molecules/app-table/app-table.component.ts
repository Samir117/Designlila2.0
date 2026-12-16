import { isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  PLATFORM_ID,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { AppPaginationComponent } from '../app-pagination/app-pagination.component';

interface CeldaExpandible {
  vistaPrevia: HTMLSpanElement;
  textoCompleto: HTMLSpanElement;
  boton: HTMLButtonElement;
  expandida: boolean;
}

@Component({
  selector: 'app-table',
  standalone: true,
  imports: [AppPaginationComponent],
  templateUrl: './app-table.component.html',
  styleUrl: './app-table.component.scss',
})
export class AppTableComponent implements AfterViewInit, OnDestroy {
  private readonly maxCaracteresCelda = 50;
  private readonly platformId = inject(PLATFORM_ID);
  private readonly tableBody = viewChild.required<ElementRef<HTMLTableSectionElement>>('tableBody');
  private observer?: MutationObserver;
  private readonly celdasExpandibles = new WeakMap<HTMLTableCellElement, CeldaExpandible>();

  readonly columns = input.required<readonly string[]>();
  readonly withCount = input(false);
  readonly pageChange = output<number>();

  protected readonly currentPage = signal(1);
  protected readonly totalRows = signal(0);
  protected readonly pageSize = 10;
  protected readonly totalPages = computed(() => Math.ceil(this.totalRows() / this.pageSize));

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const tbody = this.tableBody().nativeElement;
    this.observer = new MutationObserver(() => this.actualizarFilas(tbody));
    this.observer.observe(tbody, { childList: true, characterData: true, subtree: true });
    queueMicrotask(() => this.actualizarFilas(tbody));
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  protected cambiarPagina(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.currentPage()) {
      return;
    }

    this.currentPage.set(page);
    this.actualizarFilas(this.tableBody().nativeElement);
    this.pageChange.emit(page);
  }

  private actualizarFilas(tbody: HTMLTableSectionElement): void {
    const filas = Array.from(tbody.rows);
    const total = filas.length;
    this.totalRows.set(total);

    filas.forEach((fila) => {
      Array.from(fila.cells).forEach((celda) => this.actualizarCeldaDeTexto(celda));
    });

    const ultimaPagina = Math.ceil(total / this.pageSize);
    const pagina = Math.min(this.currentPage(), Math.max(ultimaPagina, 1));
    if (pagina !== this.currentPage()) {
      this.currentPage.set(pagina);
    }

    const primerIndiceVisible = (pagina - 1) * this.pageSize;
    filas.forEach((fila, indice) => {
      fila.hidden = indice < primerIndiceVisible || indice >= primerIndiceVisible + this.pageSize;
    });
  }

  private actualizarCeldaDeTexto(celda: HTMLTableCellElement): void {
    let estado = this.celdasExpandibles.get(celda);

    if (estado && estado.textoCompleto.parentElement !== celda) {
      this.celdasExpandibles.delete(celda);
      estado = undefined;
    }

    if (estado) {
      const texto = estado.textoCompleto.textContent?.trim() ?? '';
      const superaLimite = texto.length > this.maxCaracteresCelda;
      const textoPreview = `${texto.slice(0, this.maxCaracteresCelda).trimEnd()}…`;
      if (estado.vistaPrevia.textContent !== textoPreview) {
        estado.vistaPrevia.textContent = textoPreview;
      }
      estado.boton.hidden = !superaLimite;
      if (!superaLimite) {
        estado.expandida = false;
      }
      estado.vistaPrevia.hidden = !superaLimite || estado.expandida;
      estado.textoCompleto.hidden = superaLimite && !estado.expandida;
      const etiqueta = estado.expandida ? 'Ver menos' : 'Ver más';
      if (estado.boton.textContent !== etiqueta) {
        estado.boton.textContent = etiqueta;
      }
      estado.boton.setAttribute('aria-expanded', String(estado.expandida));
      estado.boton.setAttribute(
        'aria-label',
        estado.expandida ? 'Ver menos texto' : `Ver texto completo: ${texto}`,
      );
      return;
    }

    if (celda.children.length > 0 || celda.childNodes.length === 0) {
      return;
    }

    const nodosTexto = Array.from(celda.childNodes);
    if (nodosTexto.some((nodo) => nodo.nodeType !== Node.TEXT_NODE)) {
      return;
    }

    const texto = nodosTexto.map((nodo) => nodo.textContent ?? '').join('');
    if (texto.trim().length <= this.maxCaracteresCelda) {
      return;
    }

    const textoCompleto = document.createElement('span');
    textoCompleto.className = 'app-table__text-full';
    nodosTexto.forEach((nodo) => textoCompleto.appendChild(nodo));

    const vistaPrevia = document.createElement('span');
    vistaPrevia.className = 'app-table__text-preview';
    vistaPrevia.textContent = `${texto.trim().slice(0, this.maxCaracteresCelda).trimEnd()}…`;
    textoCompleto.hidden = true;

    const boton = document.createElement('button');
    boton.className = 'app-table__text-toggle';
    boton.type = 'button';
    boton.textContent = 'Ver más';
    boton.setAttribute('aria-expanded', 'false');
    boton.setAttribute('aria-label', `Ver texto completo: ${texto.trim()}`);

    estado = { vistaPrevia, textoCompleto, boton, expandida: false };
    this.celdasExpandibles.set(celda, estado);
    boton.addEventListener('click', () => {
      estado!.expandida = !estado!.expandida;
      vistaPrevia.hidden = estado!.expandida;
      textoCompleto.hidden = !estado!.expandida;
      boton.textContent = estado!.expandida ? 'Ver menos' : 'Ver más';
      boton.setAttribute('aria-expanded', String(estado!.expandida));
    });

    celda.append(vistaPrevia, textoCompleto, boton);
  }
}
