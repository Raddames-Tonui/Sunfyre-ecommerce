export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  subcategory: string;
  price: number;
  originalPrice: number;
  discountPercent: number;
  pricePerUnit?: string;
  image: string;
  images: string[];
  description: string;
  tags: string[];
  inStock: boolean;
  featured: boolean;
  rating: number;
  reviewCount: number;
  savingsLabel?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  image: string;
  subcategories: string[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  rewardPoints: number;
}

export interface OrderDetails {
  flightDate: string;
  destination: string;
  flightNumber: string;
}

export interface ShippingDetails {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

export interface PaymentDetails {
  nameOnCard: string;
  cardNumber: string;
  expiry: string;
  cvv: string;
}

export type CheckoutStep = 'flight' | 'shipping' | 'payment' | 'confirmation';
