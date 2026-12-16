import { Component, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SeoDocumentService } from '../../../../core/seo/seo-document.service';

@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './admin-shell.component.html',
  styleUrl: './admin-shell.component.scss',
})
export class AdminShellComponent implements OnInit {
  private readonly seoDocument = inject(SeoDocumentService);

  ngOnInit(): void {
    this.seoDocument.setPageNoIndex();
  }
}
