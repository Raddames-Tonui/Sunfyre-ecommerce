// Page for route `/search`  ->  wired up in src/routes/search.tsx
import { getRouteApi } from '@tanstack/react-router';
import { useMemo } from 'react';
import { searchProducts } from '@/data/products';
import { ProductGrid } from '@components/product/ProductGrid';
import styles from '@/css/pages/Search.module.css';

const routeApi = getRouteApi('/search');

export function SearchPage() {
  const { q } = routeApi.useSearch();
  const results = useMemo(() => (q ? searchProducts(q) : []), [q]);

  return (
    <main className="page-enter">
      <div className={styles.header}>
        <div className="container">
          <h1 className={styles.title}>
            {q ? `Search results for "${q}"` : 'Search'}
          </h1>
          {q && <p className={styles.count}>{results.length} product{results.length !== 1 ? 's' : ''} found</p>}
        </div>
      </div>
      <div className="container" style={{ padding: 'var(--space-8) var(--container-pad)' }}>
        <ProductGrid products={results} columns={4} />
      </div>
    </main>
  );
}
