export interface Product {
  id?: string;
  name: string;
  costPrice: number;
  sellingPrice: number;
  quantity: number;
}

export interface Sale {
  id?: string;
  productId: string;
  quantitySold: number;
  totalAmount: number;
  paymentMethod: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}
