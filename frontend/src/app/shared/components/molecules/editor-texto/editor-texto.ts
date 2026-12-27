import { Component, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'app-editor-texto',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => EditorTextoComponent),
      multi: true,
    },
  ],
  templateUrl: './editor-texto.html',
  styleUrl: './editor-texto.scss',
})
export class EditorTextoComponent implements ControlValueAccessor {
  readonly inputId = input.required<string>();
  readonly label = input('');

  protected readonly valor = signal('');
  protected readonly deshabilitado = signal(false);
  private onChange: (valor: string) => void = () => {};
  protected tocado: () => void = () => {};

  writeValue(valor: string | null): void {
    this.valor.set(valor ?? '');
  }

  registerOnChange(fn: (valor: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.tocado = fn;
  }

  setDisabledState(estado: boolean): void {
    this.deshabilitado.set(estado);
  }

  protected cambiar(valor: string): void {
    this.valor.set(valor);
    this.onChange(valor);
  }

  protected negrita(area: HTMLTextAreaElement): void {
    const { selectionStart: inicio, selectionEnd: fin, value } = area;
    const texto = value.slice(inicio, fin) || 'texto';
    area.setRangeText(`**${texto}**`, inicio, fin, 'select');
    this.cambiar(area.value);
    area.focus();
  }

  protected vinetas(area: HTMLTextAreaElement): void {
    const { selectionStart, selectionEnd, value } = area;
    const inicio = value.slice(0, selectionStart).lastIndexOf('\n') + 1;
    const salto = value.indexOf('\n', selectionEnd);
    const fin = salto === -1 ? value.length : salto;
    const lista = value
      .slice(inicio, fin)
      .split('\n')
      .map((linea) => (linea.startsWith('- ') ? linea : `- ${linea}`))
      .join('\n');
    area.setRangeText(lista, inicio, fin, 'end');
    this.cambiar(area.value);
    area.focus();
  }
}
