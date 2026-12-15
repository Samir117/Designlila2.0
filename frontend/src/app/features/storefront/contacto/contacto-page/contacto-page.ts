import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AppPageHeaderComponent } from '../../../../shared/components/organisms/app-page-header/app-page-header.component';
import { AppButtonComponent } from '../../../../shared/components/atoms/app-button/app-button.component';
import { AppIconComponent } from '../../../../shared/components/atoms/app-icon/app-icon.component';
import { AppInputComponent } from '../../../../shared/components/atoms/app-input/app-input.component';
import { AppTextareaComponent } from '../../../../shared/components/atoms/app-textarea/app-textarea.component';
import { WhatsAppContactService } from '../../services/whatsapp-contact.service';
@Component({
  selector: 'app-contacto-page',
  imports: [
    AppPageHeaderComponent,
    AppButtonComponent,
    AppIconComponent,
    AppInputComponent,
    AppTextareaComponent,
    ReactiveFormsModule,
  ],
  templateUrl: './contacto-page.html',
  styleUrl: './contacto-page.scss',
})
export class ContactoPage {
  private readonly formBuilder = inject(FormBuilder);
  private readonly whatsappContact = inject(WhatsAppContactService);
  protected readonly enviado = signal(false);
  protected readonly formulario = this.formBuilder.nonNullable.group({
    nombre: ['', Validators.required],
    correo: ['', [Validators.required, Validators.email]],
    necesidad: ['', Validators.required],
    fecha: [''],
    idea: [''],
  });

  enviarFormulario(): void {
    this.enviado.set(true);
    this.formulario.markAllAsTouched();

    if (this.formulario.invalid) {
      return;
    }

    const { nombre, correo, necesidad, fecha, idea } = this.formulario.getRawValue();
    const message = [
      'Hola, quiero solicitar información sobre un pedido.',
      '',
      `Nombre: ${nombre}`,
      `Correo: ${correo}`,
      `¿Qué necesito?: ${necesidad}`,
      ...(fecha ? [`¿Para cuándo?: ${fecha}`] : []),
      ...(idea ? [`Idea o detalles: ${idea}`] : []),
    ].join('\n');

    this.whatsappContact.contactar(message);
  }

  contactar(): void {
    this.whatsappContact.contactar();
  }
}
