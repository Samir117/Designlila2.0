export interface CrearTarifaEnvio {
  city: string;
  department: string;
  shipping_cost: string;
  active: boolean;
}

export interface ResultadoTarifaEnvio {
  id: number;
  city: string;
  department: string;
  shipping_cost: string;
  active: number;
}

export interface CambiarEstadoTarifaEnvio {
  active: boolean;
}
