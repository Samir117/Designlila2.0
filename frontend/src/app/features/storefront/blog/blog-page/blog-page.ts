import { Component, OnInit, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { BlogListComponent } from '../components/blog-list/blog-list.component';
import { SeoDocumentService } from '../../../../core/seo/seo-document.service';
import { canonicalSiteUrl } from '../../../../core/seo/site-seo';

const BLOG_TITLE = 'Ideas para regalar y crear | Blog Design Lila';
const BLOG_DESCRIPTION =
  'Ideas, guías e inspiración para elegir regalos personalizados y crear detalles que cuentan historias.';

@Component({
  selector: 'app-blog-page',
  standalone: true,
  imports: [BlogListComponent, RouterLink],
  templateUrl: './blog-page.html',
  styleUrl: './blog-page.scss',
})
export class BlogPage implements OnInit {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly seoDocument = inject(SeoDocumentService);

  ngOnInit(): void {
    const url = canonicalSiteUrl('/blog');
    this.title.setTitle(BLOG_TITLE);
    this.seoDocument.clearPageRobots();
    this.seoDocument.setCanonicalUrl(url);
    this.meta.updateTag({ name: 'description', content: BLOG_DESCRIPTION });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:title', content: BLOG_TITLE });
    this.meta.updateTag({ property: 'og:description', content: BLOG_DESCRIPTION });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary' });
    this.meta.updateTag({ name: 'twitter:title', content: BLOG_TITLE });
    this.meta.updateTag({ name: 'twitter:description', content: BLOG_DESCRIPTION });
    this.meta.updateTag({ name: 'author', content: 'Design Lila' });
    this.meta.removeTag('property="og:image"');
    this.meta.removeTag('property="article:published_time"');
  }
}
