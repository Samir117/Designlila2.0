import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Meta, Title } from '@angular/platform-browser';
import { SeoDocumentService } from '../../../../core/seo/seo-document.service';
import { canonicalSiteUrl } from '../../../../core/seo/site-seo';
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
export class ContactoPage implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly seoDocument = inject(SeoDocumentService);
  private readonly whatsappContact = inject(WhatsAppContactService);
  protected readonly enviado = signal(false);
  protected readonly formulario = this.formBuilder.nonNullable.group({
    nombre: ['', Validators.required],
    correo: ['', [Validators.required, Validators.email]],
    necesidad: ['', Validators.required],
    fecha: [''],
    idea: [''],
  });

  ngOnInit(): void {
    const title = 'Contacto | Design Lila';
    const description =
      'Contacta a Design Lila para solicitar regalos personalizados, papelería creativa y pedidos para eventos. Atención virtual 24/7 y envíos a toda Colombia.';
    const url = canonicalSiteUrl('/contacto');

    this.title.setTitle(title);
    this.seoDocument.clearPageRobots();
    this.seoDocument.setCanonicalUrl(url);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary' });
    this.meta.updateTag({ name: 'twitter:title', content: title });
    this.meta.updateTag({ name: 'twitter:description', content: description });
  }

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
