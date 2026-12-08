// Page for route `/category/$slug`  ->  wired up in src/routes/category.$slug.tsx
import { getRouteApi } from '@tanstack/react-router';
import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getProductsByCategory, categories } from '@/data/products';
import { ProductGrid } from '@components/product/ProductGrid';
import styles from '@/css/pages/Category.module.css';

const routeApi = getRouteApi('/category/$slug');

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
];

export function CategoryPage() {
  const { slug } = routeApi.useParams();
  const [sortBy, setSortBy] = useState('featured');
  const [selectedSub, setSelectedSub] = useState<string | null>(null);

  const category = categories.find(c => c.slug === slug) ?? {
    id: slug, name: slug.replace(/-/g, ' & '), slug, image: '', subcategories: [],
  };

  const { data: products, isLoading } = useQuery({
    queryKey: ['products', slug],
    queryFn: async () => {
      await new Promise(r => setTimeout(r, 300));
      return getProductsByCategory(slug);
    },
    staleTime: 5 * 60 * 1000,
  });

  const displayed = useMemo(() => {
    if (!products) return [];
    let list = selectedSub ? products.filter(p => p.subcategory === selectedSub) : products;
    if (sortBy === 'price-asc') list = [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') list = [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'rating') list = [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [products, sortBy, selectedSub]);

  const categoryName = category.name.charAt(0).toUpperCase() + category.name.slice(1);

  return (
    <main className="page-enter">
      {/* Breadcrumb */}
      <div className={styles.breadcrumb}>
        <div className="container">
          <span className={styles.breadCrumbLink}>Home</span>
          <span className={styles.breadSep}>/</span>
          <span className={styles.breadCurrent}>{categoryName}</span>
        </div>
      </div>

      <div className="container">
        <div className={styles.pageHeader}>
          <h1 className={styles.pageTitle}>{categoryName}</h1>
          {products && <p className={styles.resultCount}>{displayed.length} products</p>}
        </div>

        <div className={styles.layout}>
          {/* Sidebar filters */}
          <aside className={styles.sidebar}>
            <div className={styles.filterGroup}>
              <h3 className={styles.filterTitle}>Category</h3>
              <button
                className={`${styles.filterOption} ${!selectedSub ? styles.filterOptionActive : ''}`}
                onClick={() => setSelectedSub(null)}
              >
                All {categoryName}
                {!selectedSub && <CheckIcon />}
              </button>
              {category.subcategories.map(sub => (
                <button
                  key={sub}
                  className={`${styles.filterOption} ${selectedSub === sub ? styles.filterOptionActive : ''}`}
                  onClick={() => setSelectedSub(sub === selectedSub ? null : sub)}
                >
                  {sub}
                  {selectedSub === sub && <CheckIcon />}
                </button>
              ))}
            </div>

            <div className={styles.filterGroup}>
              <h3 className={styles.filterTitle}>Offers</h3>
              <label className={styles.checkLabel}>
                <input type="checkbox" className={styles.checkbox} defaultChecked />
                <span>10% Off Online</span>
              </label>
            </div>
          </aside>

          {/* Products */}
          <div className={styles.productsCol}>
            <div className={styles.toolbar}>
              <p className={styles.toolbarCount}>{displayed.length} results</p>
              <div className={styles.sortWrap}>
                <label className={styles.sortLabel}>Sort by</label>
                <select
                  className={styles.sortSelect}
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value)}
                >
                  {SORT_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <ProductGrid products={displayed} loading={isLoading} columns={3} />
          </div>
        </div>
      </div>
    </main>
  );
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
