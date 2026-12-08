import productsData from '@/data/products.json';
import type {Category, Product} from './types';

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const fetchProducts = async (filters?: {
  category?: string;
  search?: string;
  sortBy?: string;
  priceRange?: [number, number];
}): Promise<Product[]> => {
  await delay(300);
  let products = productsData.products as Product[];
  if (filters?.category && filters.category !== 'all') {
    products = products.filter((p) => p.category === filters.category);
  }
  if (filters?.search) {
    const q = filters.search.toLowerCase();
    products = products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q)
    );
  }
  if (filters?.priceRange) {
    products = products.filter(
      (p) => p.price >= filters.priceRange![0] && p.price <= filters.priceRange![1]
    );
  }
  if (filters?.sortBy) {
    const sorts: Record<string, (a: Product, b: Product) => number> = {
      featured: (a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0),
      'price-asc': (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price,
      discount: (a, b) => b.discount - a.discount,
      name: (a, b) => a.name.localeCompare(b.name),
    };
    if (sorts[filters.sortBy]) products = [...products].sort(sorts[filters.sortBy]);
  }
  return products;
};

export const fetchProductById = async (id: string): Promise<Product | null> => {
  await delay(200);
  return (productsData.products as Product[]).find((p) => p.id === id) ?? null;
};

export const fetchCategories = async (): Promise<Category[]> => {
  await delay(100);
  return productsData.categories as Category[];
};

export const fetchFeaturedProducts = async (): Promise<Product[]> => {
  await delay(200);
  return (productsData.products as Product[]).filter((p) => p.featured);
};

const RELATED_LIMIT = 12;

export const fetchRelatedProducts = async (product: Product): Promise<Product[]> => {
  await delay(200);
  const others = (productsData.products as Product[]).filter((p) => p.id !== product.id);
  const sameCategory = others.filter((p) => p.category === product.category);
  const otherCategories = others.filter((p) => p.category !== product.category);
  return [...sameCategory, ...otherCategories].slice(0, RELATED_LIMIT);
};