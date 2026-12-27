import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-texto-formato',
  templateUrl: './texto-formato.html',
  styleUrl: './texto-formato.scss',
})
export class TextoFormatoComponent {
  readonly texto = input<string | null>('');

  // Las líneas con "- " forman listas; lo que va entre ** se muestra en negrita
  protected readonly bloques = computed(() => {
    const bloques: { lista: boolean; lineas: string[][] }[] = [];
    for (const linea of (this.texto() ?? '').split(/\r?\n/)) {
      if (!linea.trim()) continue;
      const lista = linea.startsWith('- ');
      const partes = (lista ? linea.slice(2) : linea).split(/\*\*(.+?)\*\*/);
      const anterior = bloques.at(-1);
      if (lista && anterior?.lista) anterior.lineas.push(partes);
      else bloques.push({ lista, lineas: [partes] });
    }
    return bloques;
  });
}
