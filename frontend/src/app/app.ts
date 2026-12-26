import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppAlertComponent } from './shared/components/molecules/app-alert/app-alert.component';
import { CarritoFlotanteComponent } from './features/storefront/carrito/components/carrito-flotante/carrito-flotante.component';
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, AppAlertComponent, CarritoFlotanteComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {}
