import { Component, OnInit, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { SeoDocumentService } from '../../../../../core/seo/seo-document.service';
import { canonicalSiteUrl } from '../../../../../core/seo/site-seo';
import { AppPageHeaderComponent } from '../../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { CategoryGridComponent } from '../../components/category-grid/category-grid.component';

@Component({
  selector: 'app-categories-page',
  standalone: true,
  imports: [AppPageHeaderComponent, CategoryGridComponent],
  templateUrl: './categories-page.page.html',
  styleUrl: './categories-page.page.scss',
})
export class CategoriesPage implements OnInit {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly seoDocument = inject(SeoDocumentService);

  ngOnInit(): void {
    const title = 'Categorías de productos personalizados | Design Lila';
    const description =
      'Explora las categorías de regalos personalizados, papelería creativa e insumos de Design Lila.';
    const url = canonicalSiteUrl('/categorias');

    this.title.setTitle(title);
    this.seoDocument.clearPageRobots();
    this.seoDocument.setCanonicalUrl(url);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: url });
  }
}
