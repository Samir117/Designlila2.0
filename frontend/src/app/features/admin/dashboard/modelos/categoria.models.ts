export interface CategoriaCreacion {
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  meta_title: string | null;
  meta_description: string | null;
  parent_id: number | null;
}

export interface CategoriaEdicion extends CategoriaCreacion {
  active: boolean;
}

export interface CategoriaGuardada {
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
