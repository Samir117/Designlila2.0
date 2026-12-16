import { Component, OnInit, inject } from '@angular/core';
import { SeoDocumentService } from '../../../../core/seo/seo-document.service';
import { MigajasDePanComponent } from '../../../../shared/components/molecules/migajas-de-pan/migajas-de-pan.component';
import type { MigajaDePan } from '../../../../shared/modelos/migajas-de-pan.models';
import { ConsultaPedidoPanelComponent } from '../components/consulta-pedido-panel.component';

@Component({
  selector: 'app-consulta-pedido-page',
  standalone: true,
  imports: [MigajasDePanComponent, ConsultaPedidoPanelComponent],
  templateUrl: './consulta-pedido.page.html',
  styleUrl: './consulta-pedido.page.scss',
})
export class ConsultaPedidoPage implements OnInit {
  private readonly seoDocument = inject(SeoDocumentService);

  protected readonly migajas: readonly MigajaDePan[] = [
    { texto: 'Tienda', url: '/tienda' },
    { texto: 'Consultar mi pedido' },
  ];

  ngOnInit(): void {
    this.seoDocument.setPageNoIndex();
  }
}
