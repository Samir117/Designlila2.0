import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppAlertComponent } from './shared/components/molecules/app-alert/app-alert.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, AppAlertComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
}
