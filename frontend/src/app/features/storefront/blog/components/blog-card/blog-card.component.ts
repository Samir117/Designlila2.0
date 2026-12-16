import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { BlogResumenPublico } from '../../modelos/blog-publico.models';

@Component({
  selector: 'app-blog-card',
  standalone: true,
  imports: [DatePipe, RouterLink],
  templateUrl: './blog-card.component.html',
  styleUrl: './blog-card.component.scss',
})
export class BlogCardComponent {
  readonly article = input.required<BlogResumenPublico>();
  readonly featured = input(false);
}
