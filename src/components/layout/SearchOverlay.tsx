import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from '@tanstack/react-router';
import productsData from '@/data/products.json';
import type { Product } from '@/lib/types';
import { useUIStore } from '@/store/uiStore';
import './SearchOverlay.css';

interface SearchOverlayProps {
    onClose: () => void;
}

interface SearchTerm {
    label: string;
    hot?: boolean; // hot terms get the flame icon
}

/* Edit these to whatever people actually search for in your store */
const SEARCH_TERMS: SearchTerm[] = [
    { label: 'Creed', hot: true },
    { label: 'Rolex', hot: true },
    { label: 'Chanel', hot: true },
    { label: 'Whisky' },
    { label: 'Gucci' },
    { label: 'AirPods' },
    { label: 'Dior' },
    { label: 'Omega' },
    { label: 'Tiffany' },
    { label: 'Louis Vuitton' },
];

const VISIBLE_TERMS = 5;
const MAX_TILES = 12;

/* Product tag -> label shown in the corner of the tile (first match wins) */
const TAG_PRIORITY = ['new-in', 'exclusive', 'limited', 'bestseller', 'iconic'];
const TAG_LABELS: Record<string, string> = {
    'new-in': 'New Arrival',
    exclusive: 'Exclusive',
    limited: 'Limited Edition',
    bestseller: 'Best Seller',
    iconic: 'Iconic',
};

const getTagLabel = (product: Product): string | null => {
    const match = TAG_PRIORITY.find((tag) => product.tags.includes(tag));
    return match ? TAG_LABELS[match] : null;
};

const ALL_PRODUCTS = productsData.products as Product[];

/* Featured products first, capped at two rows of six */
const RECOMMENDED = [...ALL_PRODUCTS]
    .sort((a, b) => Number(b.featured) - Number(a.featured))
    .slice(0, MAX_TILES);

const FlameIcon: React.FC = () => (
    <svg
        className="search-overlay__flame"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
    </svg>
);

export const SearchOverlay: React.FC<SearchOverlayProps> = ({ onClose }) => {
    /* This component is only mounted while search is open,
       so this state resets automatically every time it opens. */
    const [query, setQuery] = useState('');
    const [showAllTerms, setShowAllTerms] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const navigate = useNavigate();
    const setActiveCategory = useUIStore((s) => s.setActiveCategory);

    /* Focus the input and lock page scroll while the overlay is open */
    useEffect(() => {
        inputRef.current?.focus();
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, []);

    /* Close on Escape */
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [onClose]);

    const trimmed = query.trim();
    const isSearching = trimmed.length > 0;

    const results = useMemo(() => {
        if (!trimmed) return [];
        const q = trimmed.toLowerCase();
        return ALL_PRODUCTS.filter(
            (p) =>
                p.name.toLowerCase().includes(q) ||
                p.brand.toLowerCase().includes(q) ||
                p.category.toLowerCase().includes(q)
        );
    }, [trimmed]);

    const tiles = isSearching ? results.slice(0, MAX_TILES) : RECOMMENDED;
    const visibleTerms = showAllTerms ? SEARCH_TERMS : SEARCH_TERMS.slice(0, VISIBLE_TERMS);

    /* Full search on the shop page. Reset the category first, otherwise a
       category picked earlier would silently filter the search results. */
    const goToShop = (term: string) => {
        const q = term.trim();
        if (!q) return;
        setActiveCategory('all');
        onClose();
        navigate({ to: '/shop', search: { q } });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        goToShop(query);
    };

    return createPortal(
        <div className="search-overlay" role="dialog" aria-modal="true" aria-label="Search">
            <button
                type="button"
                className="search-overlay__close"
                onClick={onClose}
                aria-label="Close search"
            >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 6 6 18M6 6l12 12" />
                </svg>
            </button>

            <div className="search-overlay__scroll">
                <div className="search-overlay__inner">
                    <form className="search-overlay__form" onSubmit={handleSubmit} role="search">
                        <svg
                            className="search-overlay__form-icon"
                            width="28"
                            height="28"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            aria-hidden="true"
                        >
                            <circle cx="11" cy="11" r="8" />
                            <path d="m21 21-4.35-4.35" />
                        </svg>
                        <input
                            ref={inputRef}
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="What are you looking for?"
                            className="search-overlay__input"
                            aria-label="Search products"
                            autoComplete="off"
                        />
                        {query && (
                            <button
                                type="button"
                                className="search-overlay__clear"
                                onClick={() => {
                                    setQuery('');
                                    inputRef.current?.focus();
                                }}
                            >
                                Clear
                            </button>
                        )}
                    </form>

                    {/* Most frequently searched (hidden while typing) */}
                    {!isSearching && (
                        <section className="search-overlay__section">
                            <div className="search-overlay__section-head">
                                <h2 className="search-overlay__heading">Most frequently searched</h2>
                                <button
                                    type="button"
                                    className="search-overlay__link"
                                    onClick={() => setShowAllTerms((s) => !s)}
                                >
                                    {showAllTerms ? 'View Less' : 'View More'}
                                </button>
                            </div>
                            <div className="search-overlay__chips">
                                {visibleTerms.map((term) => (
                                    <button
                                        key={term.label}
                                        type="button"
                                        className="search-overlay__chip"
                                        onClick={() => goToShop(term.label)}
                                    >
                                        {term.hot && <FlameIcon />}
                                        {term.label}
                                    </button>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* Recommendations, or live results while typing */}
                    <section className="search-overlay__section">
                        <div className="search-overlay__section-head">
                            <h2 className="search-overlay__heading">
                                {isSearching ? `Results for "${trimmed}"` : 'Recommendations'}
                            </h2>
                            {isSearching && results.length > 0 && (
                                <button
                                    type="button"
                                    className="search-overlay__link"
                                    onClick={() => goToShop(trimmed)}
                                >
                                    View all results
                                </button>
                            )}
                        </div>

                        {tiles.length > 0 ? (
                            <div className="search-overlay__grid">
                                {tiles.map((product) => {
                                    const tag = getTagLabel(product);
                                    return (
                                        <Link
                                            key={product.id}
                                            to="/product/$id"
                                            params={{ id: product.id }}
                                            className="search-overlay__tile"
                                            onClick={onClose}
                                        >
                                            {tag && <span className="search-overlay__tag">{tag}</span>}
                                            <span className="search-overlay__tile-img-wrap">
                        <img
                            src={product.image}
                            alt=""
                            className="search-overlay__tile-img"
                            loading="lazy"
                        />
                      </span>
                                            <span className="search-overlay__tile-name">{product.name}</span>
                                        </Link>
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="search-overlay__empty">
                                {`No products found for "${trimmed}". Try a brand or product name.`}
                            </p>
                        )}
                    </section>
                </div>
            </div>
        </div>,
        document.body
    );
};