import { Component, inject } from '@angular/core';
import { AppAlertService } from '../../../services/app-alert.service';

@Component({
  selector: 'app-alert',
  standalone: true,
  templateUrl: './app-alert.component.html',
  styleUrl: './app-alert.component.scss',
})
export class AppAlertComponent {
  protected readonly alerts = inject(AppAlertService);
}
