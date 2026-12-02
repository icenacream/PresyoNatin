import { useState } from 'react';
import { productUnit } from '../utils/format.js';

export function AdminProductGrid({ products, onEdit }) {
  const [category, onCategoryChange] = useState(null);
  const categories = [...new Set(products.map((product) => product.category))].sort((a, b) => a.localeCompare(b));
  const visibleProducts = category === null ? products : products.filter((product) => product.category === category);

  return <section className="admin-products" aria-label="Product catalog">
    <p id="admin-product-filter-label">Filter products on this page by category</p>
    <div className="admin-product-filters" role="group" aria-labelledby="admin-product-filter-label">
      {[null, ...categories].map((value) => <button
        key={value === null ? 'all' : `category-${value}`}
        type="button"
        className={`button${category === value ? ' button--primary' : ''}`}
        aria-pressed={category === value}
        aria-controls="admin-product-grid"
        onClick={() => onCategoryChange(value)}
      >{value === null ? 'All' : value}</button>)}
    </div>
    <p className="sr-only" role="status" aria-atomic="true">{visibleProducts.length} products shown{category === null ? '' : ` in ${category}`}.</p>
    <div className="admin-product-grid" id="admin-product-grid">
      {visibleProducts.map((product) => <article className="catalog-card admin-product-card" key={product.id} aria-labelledby={`product-title-${product.id}`}>
        <p className="catalog-card__type">{product.category}</p>
        <h2 id={`product-title-${product.id}`}>{product.name}</h2>
        <p>{product.variety}{product.brand ? ` · ${product.brand}` : ''}</p>
        <p>{productUnit(product)}</p>
        <span className="admin-product-status">{product.active ? 'Active' : 'Inactive'}</span>
        <p className="admin-product-id">ID: {product.id}</p>
        <div className="catalog-card__footer">
          <button className="button" type="button" onClick={() => onEdit(product)}>Edit {product.name}</button>
        </div>
      </article>)}
    </div>
    {!visibleProducts.length && <p>No products match this category.</p>}
  </section>;
}
