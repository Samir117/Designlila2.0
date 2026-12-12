export interface CategoriaPublica {
  id: number;
  categoria_padre_id: number | null;
  nombre: string;
  slug: string;
  descripcion: string | null;
  imagen: string | null;
  meta_title: string | null;
  meta_description: string | null;
  estado: number;
  orden: number;
}
