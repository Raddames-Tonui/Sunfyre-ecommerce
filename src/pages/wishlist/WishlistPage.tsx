// Page for route `/wishlist`  ->  wired up in src/routes/wishlist.tsx
import React from 'react'
import { Link } from '@tanstack/react-router'
import { useAuth } from '@/auth/useAuth'
import { useCommerceStore } from '@/store/commerceStore'
import { ProductCard } from '@/components/product/ProductCard'
import { Button } from '@/components/ui/Button'
import productsData from '@/data/products.json'
import type { Product } from '@/lib/types'
import '@css/routes/wishlist.css'

export function WishlistPage() {
  const { isAuthenticated } = useAuth()
  const wishlist = useCommerceStore((state) => state.wishlist)
  const allProducts = productsData.products as Product[]
  const wishedProducts = allProducts.filter((p) => wishlist.includes(p.id))

  return (
    <div className="wishlist-page">
      <div className="wishlist-page__hero">
        <div className="container">
          <h1 className="wishlist-page__title">Wishlist</h1>
        </div>
      </div>
      <div className="container wishlist-page__body">
        <div className="wishlist-page__main">
          {!isAuthenticated && (
            <div className="wishlist-signin-note">
              <p>Sign in to save your wishlist and access it on other devices.</p>
              <Link to="/auth/login"><Button variant="primary" size="sm">Sign in / Register →</Button></Link>
            </div>
          )}
          {wishedProducts.length === 0 ? (
            <div className="wishlist-empty">
              <div style={{ fontSize: '3rem', marginBottom: 16 }}>❤️</div>
              <h2>Your wishlist is empty</h2>
              <p>Save items you love by clicking the heart icon on any product.</p>
              <Link to="/shop"><Button variant="primary" style={{ marginTop: 16 }}>Browse Products →</Button></Link>
            </div>
          ) : (
            <div className="wishlist-grid">
              {wishedProducts.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
