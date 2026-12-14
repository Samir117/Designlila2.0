import { Component, inject } from '@angular/core';
import { AppInputComponent } from '../../../../shared/components/atoms/app-input/app-input.component';
import { AppButtonComponent } from '../../../../shared/components/atoms/app-button/app-button.component';
import { RouterLink, Router } from '@angular/router';
import { CarritoService } from '../../carrito/services/carrito.service';
import { AppIconComponent } from '../../../../shared/components/atoms/app-icon/app-icon.component';
@Component({
  selector: 'app-storefront-navbar',
  standalone: true,
  templateUrl: './storefront-navbar.component.html',
  styleUrl: './storefront-navbar.component.scss',
  imports: [AppInputComponent, AppButtonComponent, RouterLink, AppIconComponent],
})
export class StorefrontNavbarComponent {
  private readonly router = inject(Router);
  protected readonly carrito = inject(CarritoService);

  protected abrirConsulta(): void {
    void this.router.navigate(['/consulta-pedido']);
  }
}
