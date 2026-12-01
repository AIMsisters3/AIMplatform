import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Heart, Package, ShoppingCart, ChevronRight } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import api from '../api/axios.js';

const AVAILABILITY_KEY = {
  in_stock: null, // the common case — no badge needed, keeps the grid calm
  on_order: 'product_on_order',
  out_of_stock: 'product_out_of_stock',
};

export default function ProductCard({ product, onWishlistChange }) {
  const { addItem } = useCart();
  const { user } = useAuth();
  const { t } = useLanguage();
  const [added, setAdded] = useState(false);
  const [wishlisted, setWishlisted] = useState(!!product.is_wishlisted);
  const [wishlistBusy, setWishlistBusy] = useState(false);

  const price = product.effective_price ?? (product.sale_price ?? product.price);
  const onSale = Number(price) < Number(product.price);
  const availability = product.availability || 'in_stock';
  const canQuickAdd = availability !== 'out_of_stock' && (product.variant_count || 0) === 0;

  function handleAddToCart(e) {
    e.preventDefault();
    e.stopPropagation();
    addItem(product, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  async function handleWishlist(e) {
    e.preventDefault();
    e.stopPropagation();
    if (!user || wishlistBusy) return;
    setWishlistBusy(true);
    try {
      const { data } = await api.post(`/wishlist/${product.id}`);
      setWishlisted(data.data.wishlisted);
      onWishlistChange?.(product.id, data.data.wishlisted);
    } catch {
      // best-effort — leave the heart in its previous state
    } finally {
      setWishlistBusy(false);
    }
  }

  return (
    <Link
      to={`/shop/${product.slug}`}
      className="glass-card overflow-hidden group cursor-pointer hover:-translate-y-1 transition-transform block"
    >
      <div className="relative aspect-[4/5] bg-brand-gradient-soft overflow-hidden">
        {product.thumbnail ? (
          // Every card in the grid is the same fixed size (aspect-[4/5])
          // so the grid stays even - object-cover fills that box
          // completely with the thumbnail, no empty bars, same as a
          // YouTube tile: uniform box, image scaled to fill it.
          <img src={product.thumbnail} alt={product.name} loading="lazy" decoding="async" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="w-10 h-10 text-secondary/50" />
          </div>
        )}

        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5 items-start">
          {onSale && <span className="px-2.5 py-1 rounded-full bg-accent text-white text-[10px] font-bold">{t('product_sale')}</span>}
          {!!product.is_new && <span className="px-2.5 py-1 rounded-full bg-secondary text-white text-[10px] font-bold">{t('product_new')}</span>}
          {AVAILABILITY_KEY[availability] && (
            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${availability === 'on_order' ? 'bg-sky-500 text-white' : 'bg-ink/70 text-white'}`}>
              {t(AVAILABILITY_KEY[availability])}
            </span>
          )}
        </div>

        {user && (
          <button
            onClick={handleWishlist}
            aria-label={wishlisted ? t('product_remove_wishlist') : t('product_add_wishlist')}
            className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 backdrop-blur shadow-glass flex items-center justify-center hover:scale-110 transition-transform"
          >
            <Heart className={`w-4 h-4 transition-colors ${wishlisted ? 'fill-accent text-accent' : 'text-ink/50'}`} />
          </button>
        )}
      </div>
      {/* Compact, SHEIN-style footer: small type, price + a round icon
          button sharing one row instead of a full-width "Add to Cart"
          bar - the bar alone was most of this card's extra height,
          which is what kept the grid from packing as densely as a
          reference site's. */}
      <div className="p-2 sm:p-2.5">
        {product.brand && <p className="text-[10px] font-semibold text-ink/40 uppercase tracking-wide mb-0.5">{product.brand}</p>}
        <h3 className="font-display font-medium text-[12px] sm:text-[13px] leading-snug mb-1 line-clamp-2 group-hover:text-secondary transition-colors">
          {product.name}
        </h3>
        <div className="flex items-center justify-between gap-1.5">
          <div className="min-w-0">
            <span className="font-bold text-accent text-sm sm:text-[15px]">N$ {Number(price).toFixed(2)}</span>
            {onSale && (
              <span className="block text-[10px] text-ink/40 line-through">N$ {Number(product.price).toFixed(2)}</span>
            )}
          </div>
          {canQuickAdd ? (
            <button
              onClick={handleAddToCart}
              aria-label={t('product_add_to_cart')}
              className={`shrink-0 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition ${
                added ? 'bg-emerald-500 text-white' : 'bg-brand-gradient text-white hover:opacity-90'
              }`}
            >
              {added ? <Check className="w-3.5 h-3.5" /> : <ShoppingCart className="w-3.5 h-3.5" />}
            </button>
          ) : (
            <span
              aria-label={(product.variant_count || 0) > 0 ? t('product_select_options') : t('product_view_details')}
              className="shrink-0 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center bg-surface text-ink/40"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
