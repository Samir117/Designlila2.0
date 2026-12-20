import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin, finalize } from 'rxjs';
import { MensajeErrorService } from '../../../../../core/api/mensaje-error.service';
import { AdminAuthService } from '../../../../../core/auth/admin-auth.service';
import { AppBadgeComponent } from '../../../../../shared/components/atoms/app-badge/app-badge.component';
import { AppButtonComponent } from '../../../../../shared/components/atoms/app-button/app-button.component';
import { AppInputComponent } from '../../../../../shared/components/atoms/app-input/app-input.component';
import { AppSkeletonComponent } from '../../../../../shared/components/atoms/app-skeleton/app-skeleton.component';
import { AppCardComponent } from '../../../../../shared/components/molecules/app-card/app-card.component';
import { AppErrorMessageComponent } from '../../../../../shared/components/molecules/app-error-message/app-error-message.component';
import { AppModalComponent } from '../../../../../shared/components/molecules/app-modal/app-modal.component';
import { AppTableComponent } from '../../../../../shared/components/molecules/app-table/app-table.component';
import { AppPageHeaderComponent } from '../../../../../shared/components/organisms/app-page-header/app-page-header.component';
import type {
  RolAdministrativo,
  UsuarioAdministrativo,
  UsuarioAdministrativoPayload,
} from '../../modelos/usuarios.models';
import { UsuariosAdminService } from '../../services/usuarios-admin.service';

@Component({
  selector: 'app-gestionar-usuarios',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    AppBadgeComponent,
    AppButtonComponent,
    AppCardComponent,
    AppErrorMessageComponent,
    AppInputComponent,
    AppSkeletonComponent,
    AppModalComponent,
    AppPageHeaderComponent,
    AppTableComponent,
  ],
  templateUrl: './gestionar-usuarios.html',
  styleUrl: './gestionar-usuarios.scss',
})
export class GestionarUsuarios implements OnInit {
  private readonly usuariosService = inject(UsuariosAdminService);
  private readonly auth = inject(AdminAuthService);
  private readonly mensajeError = inject(MensajeErrorService);

  protected readonly usuarios = signal<UsuarioAdministrativo[]>([]);
  protected readonly roles = signal<RolAdministrativo[]>([]);
  protected readonly cargando = signal(false);
  protected readonly guardando = signal(false);
  protected readonly modalAbierto = signal(false);
  protected readonly usuarioEditando = signal<UsuarioAdministrativo | null>(null);
  protected readonly idsRolesSeleccionados = signal<number[]>([]);
  protected readonly idsRolesOriginales = signal<number[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly mensajeExito = signal<string | null>(null);
  protected readonly columnas = [
    'Nombre',
    'Correo',
    'Roles',
    'Estado',
    'Último acceso',
    'Acciones',
  ];

  protected readonly formulario = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(150)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(190)],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.minLength(12), Validators.maxLength(200)],
    }),
    active: new FormControl(true, { nonNullable: true }),
  });

  ngOnInit(): void {
    this.cargarDatos();
  }

  protected abrirCreacion(): void {
    this.usuarioEditando.set(null);
    this.idsRolesSeleccionados.set([]);
    this.idsRolesOriginales.set([]);
    this.formulario.reset({ name: '', email: '', password: '', active: true });
    this.formulario.controls.password.setValidators([
      Validators.required,
      Validators.minLength(12),
      Validators.maxLength(200),
    ]);
    this.formulario.controls.password.updateValueAndValidity();
    this.error.set(null);
    this.mensajeExito.set(null);
    this.modalAbierto.set(true);
  }

  protected abrirEdicion(usuario: UsuarioAdministrativo): void {
    if (usuario.id === this.auth.user()?.id) {
      this.error.set('No puedes editar tu propia cuenta desde este módulo.');
      return;
    }

    const nombresRoles = (usuario.roles ?? '').split(',').filter(Boolean);
    this.usuarioEditando.set(usuario);
    const idsRoles = this.roles()
      .filter((rol) => nombresRoles.includes(rol.name))
      .map((rol) => rol.id);
    this.idsRolesSeleccionados.set(idsRoles);
    this.idsRolesOriginales.set(idsRoles);
    this.formulario.reset({
      name: usuario.name,
      email: usuario.email,
      password: '',
      active: usuario.active === 1,
    });
    this.formulario.controls.password.setValidators([
      Validators.minLength(12),
      Validators.maxLength(200),
    ]);
    this.formulario.controls.password.updateValueAndValidity();
    this.error.set(null);
    this.mensajeExito.set(null);
    this.modalAbierto.set(true);
  }

  protected alternarRol(rolId: number, event: Event): void {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    this.idsRolesSeleccionados.update((seleccionados) =>
      input.checked
        ? [...new Set([...seleccionados, rolId])]
        : seleccionados.filter((id) => id !== rolId),
    );
  }

  protected guardar(): void {
    this.error.set(null);
    this.formulario.markAllAsTouched();

    const usuarioActual = this.usuarioEditando();
    const controlPassword = this.formulario.controls.password;
    const password = controlPassword.value.trim();
    if (this.formulario.invalid || this.idsRolesSeleccionados().length === 0) {
      if (this.idsRolesSeleccionados().length === 0) {
        this.error.set('Selecciona al menos un rol para esta cuenta.');
      }
      return;
    }

    const valores = this.formulario.getRawValue();
    const payload: UsuarioAdministrativoPayload = {
      name: valores.name.trim(),
      email: valores.email.trim(),
      role_ids: this.idsRolesSeleccionados(),
      ...(password ? { password } : {}),
      ...(usuarioActual ? { active: valores.active } : {}),
    };

    this.guardando.set(true);
    const solicitud = usuarioActual
      ? this.usuariosService.actualizarUsuario(usuarioActual.id, payload)
      : this.usuariosService.crearUsuario(payload);

    solicitud.pipe(finalize(() => this.guardando.set(false))).subscribe({
      next: () => {
        this.modalAbierto.set(false);
        this.mensajeExito.set(
          usuarioActual ? 'Los cambios del usuario se guardaron.' : 'La cuenta se creó correctamente.',
        );
        this.cargarDatos();
      },
      error: (error: unknown) => this.error.set(this.mensajeError.obtener(error)),
    });
  }

  protected cerrarModal(): void {
    if (!this.guardando()) {
      this.modalAbierto.set(false);
    }
  }

  protected hayCambiosSinGuardar(): boolean {
    if (this.guardando()) return false;

    const seleccionados = [...this.idsRolesSeleccionados()].sort((a, b) => a - b);
    const originales = [...this.idsRolesOriginales()].sort((a, b) => a - b);
    const cambiaronRoles =
      seleccionados.length !== originales.length ||
      seleccionados.some((id, index) => id !== originales[index]);

    return this.formulario.dirty || cambiaronRoles;
  }

  protected rolesDe(usuario: UsuarioAdministrativo): string {
    return usuario.roles?.replaceAll(',', ', ') || 'Sin rol';
  }

  protected esUsuarioActual(usuario: UsuarioAdministrativo): boolean {
    return usuario.id === this.auth.user()?.id;
  }

  private cargarDatos(): void {
    this.error.set(null);
    this.cargando.set(true);
    forkJoin({
      usuarios: this.usuariosService.listarUsuarios(),
      roles: this.usuariosService.listarRoles(),
    })
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: ({ usuarios, roles }) => {
          this.usuarios.set(usuarios);
          this.roles.set(roles);
        },
        error: (error: unknown) => this.error.set(this.mensajeError.obtener(error)),
      });
  }
}
