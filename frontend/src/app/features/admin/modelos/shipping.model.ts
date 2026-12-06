export interface ShippingRate {
  id: number;
  city: string;
  department: string;
  shipping_cost: string;
  active: number;
}

export interface ShippingRateDraft {
  city: string;
  department: string;
  shipping_cost: string;
  active: boolean;
}