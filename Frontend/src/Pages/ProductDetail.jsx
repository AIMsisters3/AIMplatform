import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Heart, Check, Minus, Plus, Truck, MapPin, Package, ShieldCheck,
  ChevronRight, AlertCircle, Star, Loader2, BellRing,
} from 'lucide-react';
import api from '../api/axios.js';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import ProductCard from '../Components/ProductCard.jsx';
import FloatingCartButton from '../Components/FloatingCartButton.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

const ATTRIBUTE_LABEL_KEY = {
  size: 'attr_size', color: 'attr_color', fit: 'attr_fit', material: 'attr_material',
  author: 'attr_author', isbn: 'attr_isbn', format: 'attr_format', pages: 'attr_pages',
  ingredients: 'attr_ingredients', allergens: 'attr_allergens', weight_volume: 'attr_weight_volume',
  best_before: 'attr_best_before', storage_instructions: 'attr_storage', batch_number: 'attr_batch_number',
  usage_instructions: 'attr_usage_instructions', warnings: 'attr_warnings', expiry_date: 'attr_expiry_date',
  dimensions: 'attr_dimensions',
};

const AVAILABILITY_META_KEY = {
  in_stock: { labelKey: 'pd_in_stock', className: 'text-emerald-600 bg-emerald-50' },
  on_order: { labelKey: 'pd_available_on_order', className: 'text-sky-600 bg-sky-50' },
  out_of_stock: { labelKey: 'pd_out_of_stock', className: 'text-red-600 bg-red-50' },
};

function Stars({ value, size = 'w-4 h-4' }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`${size} ${n <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'text-ink/15'}`} />
      ))}
    </div>
  );
}

function ReviewForm({ productId, onSubmitted }) {
  const { t } = useLanguage();
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post(`/products/${productId}/reviews`, { rating, review: text.trim() || undefined });
      onSubmitted();
    } catch (err) {
      setError(err.response?.data?.message || t('pd_review_submit_error'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="glass-card p-5 space-y-3">
      <p className="text-sm font-semibold">{t('pd_rate_product')}</p>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} stars`}>
            <Star className={`w-6 h-6 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-ink/20'}`} />
          </button>
        ))}
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t('pd_review_placeholder')}
        rows={3}
        maxLength={2000}
        className="w-full px-3 py-2 rounded-xl2 border border-ink/10 text-sm resize-none"
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
      <button
        type="submit"
        disabled={submitting}
        className="px-4 py-2 rounded-xl2 bg-brand-gradient text-white text-xs font-semibold shadow-glass disabled:opacity-60 flex items-center gap-1.5"
      >
        {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />} {t('pd_submit_review')}
      </button>
    </form>
  );
}

/**
 * "Notify me when back in stock" — shown when the customer's selected
 * size/color is out of stock, or isn't a combination the admin has
 * configured at all. Captures interest only; never promises a restock
 * date or reserves anything (see Backend/models/StockRequest.php).
 */
function StockRequestForm({ product, variantId, requestedAttributes, user }) {
  const { t } = useLanguage();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!name.trim() || !phone.trim()) {
      setError(t('pd_stockreq_missing_fields'));
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/stock-requests', {
        product_id: product.id,
        variant_id: variantId || undefined,
        requested_attributes: !variantId && requestedAttributes ? requestedAttributes : undefined,
        quantity,
        customer_name: name.trim(),
        customer_phone: phone.trim(),
      });
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.message || t('pd_stockreq_submit_error'));
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <p className="flex items-center gap-2 text-sm font-semibold text-emerald-600 bg-emerald-50 rounded-xl2 px-4 py-3">
        <Check className="w-4 h-4 shrink-0" /> {t('pd_stockreq_done')}
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-amber-50 border border-amber-200 rounded-xl2 p-4 space-y-2.5">
      <p className="flex items-center gap-1.5 text-sm font-semibold text-amber-700">
        <BellRing className="w-4 h-4 shrink-0" />
        {requestedAttributes && Object.keys(requestedAttributes).length > 0
          ? t('pd_stockreq_variant_oos').replace('{attrs}', Object.values(requestedAttributes).join(' / '))
          : t('pd_stockreq_item_oos')}
        {' '}{t('pd_stockreq_question')}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('pd_your_name')}
          className="px-3 py-2 rounded-xl2 border border-ink/10 text-sm focus:outline-none focus:ring-2 focus:ring-secondary" />
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t('pd_phone_number')} type="tel"
          className="px-3 py-2 rounded-xl2 border border-ink/10 text-sm focus:outline-none focus:ring-2 focus:ring-secondary" />
        <input type="number" min="1" value={quantity} onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
          placeholder={t('pd_quantity')} className="px-3 py-2 rounded-xl2 border border-ink/10 text-sm focus:outline-none focus:ring-2 focus:ring-secondary" />
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
      <button type="submit" disabled={submitting}
        className="px-4 py-2 rounded-xl2 bg-amber-600 text-white text-xs font-semibold shadow-glass disabled:opacity-60 flex items-center gap-1.5">
        {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />} {t('pd_notify_me')}
      </button>
    </form>
  );
}

function ProductReviews({ productId, user }) {
  const { t } = useLanguage();
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({ count: 0, average: 0 });
  const [eligibility, setEligibility] = useState(null);
  const [loading, setLoading] = useState(true);
  const [justSubmitted, setJustSubmitted] = useState(false);

  function load() {
    api.get(`/products/${productId}/reviews`)
      .then((r) => {
        setItems(r.data.data.items || []);
        setSummary(r.data.data.summary || { count: 0, average: 0 });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, [productId]);

  useEffect(() => {
    if (!user) { setEligibility(null); return; }
    api.get(`/products/${productId}/reviews/eligibility`).then((r) => setEligibility(r.data.data)).catch(() => setEligibility(null));
  }, [productId, user]);

  if (loading) return null;

  return (
    <div className="mt-16">
      <div className="flex items-center gap-3 mb-6">
        <h2 className="text-lg font-display font-bold text-ink">{t('pd_reviews')}</h2>
        {summary.count > 0 && (
          <>
            <Stars value={summary.average} />
            <span className="text-sm text-ink/50">{summary.average.toFixed(1)} · {t(summary.count === 1 ? 'pd_review_count_one' : 'pd_review_count_many').replace('{n}', summary.count)}</span>
          </>
        )}
      </div>

      {user && eligibility?.eligible && !justSubmitted && (
        <div className="mb-6">
          <ReviewForm productId={productId} onSubmitted={() => { setJustSubmitted(true); load(); }} />
        </div>
      )}
      {justSubmitted && (
        <p className="mb-6 text-sm text-emerald-600">{t('pd_review_thanks')}</p>
      )}
      {user && eligibility && !eligibility.eligible && eligibility.reason === 'no_verified_purchase' && (
        <p className="mb-6 text-xs text-ink/40">{t('pd_review_verified_only')}</p>
      )}

      {items.length === 0 ? (
        <p className="text-sm text-ink/40">{t('pd_no_reviews')}</p>
      ) : (
        <div className="space-y-4">
          {items.map((r) => (
            <div key={r.id} className="glass-card p-5">
              <div className="flex items-center justify-between mb-1.5">
                <p className="font-semibold text-sm">{r.user_name}</p>
                <Stars value={r.rating} />
              </div>
              <p className="text-xs text-ink/40 mb-2">{new Date(r.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</p>
              {r.review && <p className="text-sm text-ink/70">{r.review}</p>}
              {r.admin_response && (
                <div className="mt-3 pl-4 border-l-2 border-secondary/30">
                  <p className="text-xs font-semibold text-secondary mb-1">{t('pd_response_from')}</p>
                  <p className="text-sm text-ink/60">{r.admin_response}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProductDetail() {
  const { t } = useLanguage();
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { user } = useAuth();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [fallbackRelated, setFallbackRelated] = useState([]);
  const [deliveryAreas, setDeliveryAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedAttrs, setSelectedAttrs] = useState({});
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);
  const [addError, setAddError] = useState('');

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    api.get(`/products/${slug}`)
      .then((r) => {
        const item = r.data?.data?.item;
        if (!item) { setNotFound(true); return; }
        setProduct(item);
        setRelated(r.data?.data?.related || []);
        setWishlisted(!!item.is_wishlisted);
        setActiveImage(0);
        setSelectedAttrs({});
        setQuantity(1);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    api.get('/delivery-areas').then((r) => setDeliveryAreas(r.data?.data?.items || [])).catch(() => setDeliveryAreas([]));
  }, []);

  // Shopping must never dead-end below a product (bug report: "the user
  // doesnt always have to go back once they open the product... below
  // the review of an opened item must the shop continue"). related is a
  // purchase/wishlist-ranked match that's legitimately empty for a new or
  // uncategorized product — this fallback guarantees something to keep
  // browsing either way.
  useEffect(() => {
    if (!product || related.length > 0) { setFallbackRelated([]); return; }
    api.get('/products', { params: { limit: 9 } })
      .then((r) => setFallbackRelated((r.data?.data?.items || []).filter((p) => p.id !== product.id).slice(0, 8)))
      .catch(() => setFallbackRelated([]));
  }, [product, related.length]);

  // Which attribute keys (Size, Color, ...) this product's variants vary
  // by, and the distinct values offered for each — built from whatever
  // the admin actually entered, not a fixed schema.
  const variantAxes = useMemo(() => {
    const variants = product?.variants || [];
    const axes = {};
    for (const v of variants) {
      for (const [key, value] of Object.entries(v.attributes || {})) {
        axes[key] = axes[key] || new Set();
        axes[key].add(value);
      }
    }
    return Object.entries(axes).map(([key, values]) => ({ key, values: Array.from(values) }));
  }, [product]);

  const hasVariants = variantAxes.length > 0;
  const allAxesSelected = !hasVariants || variantAxes.every((axis) => selectedAttrs[axis.key]);

  const matchedVariant = useMemo(() => {
    if (!hasVariants) return null;
    const variants = product?.variants || [];
    return variants.find((v) =>
      variantAxes.every((axis) => selectedAttrs[axis.key] === v.attributes[axis.key])
    ) || null;
  }, [hasVariants, product, variantAxes, selectedAttrs]);

  // The customer picked a full size/color combination, but the admin
  // never actually configured that exact one as a variant — distinct
  // from "hasn't finished picking yet" (allAxesSelected false), which
  // needs a different message.
  const variantUnavailable = hasVariants && allAxesSelected && !matchedVariant;

  const images = product?.images?.length ? product.images : (product?.thumbnail ? [{ url: product.thumbnail, alt_text: product.name }] : []);
  const price = product ? Number(matchedVariant?.price_override ?? product.effective_price ?? product.price) : 0;
  const compareAtPrice = product && !matchedVariant?.price_override && price < Number(product.price) ? Number(product.price) : null;

  const availability = product ? product.availability : 'out_of_stock';
  const availableToOrder = hasVariants
    ? (matchedVariant ? (matchedVariant.stock_quantity - (matchedVariant.reserved_quantity || 0)) > 0 : null)
    : availability !== 'out_of_stock';

  // Cart-time stock check starts here, not at checkout: a shopper can
  // never even select more units than are actually available right now.
  // On-order items aren't stock-limited the same way, so they have no cap.
  const maxQuantity = useMemo(() => {
    if (!product || product.sourcing_type === 'on_order') return null;
    if (hasVariants) {
      return matchedVariant ? Math.max(0, matchedVariant.stock_quantity - (matchedVariant.reserved_quantity || 0)) : null;
    }
    return Math.max(0, (product.stock_quantity || 0) - (product.reserved_quantity || 0));
  }, [product, hasVariants, matchedVariant]);

  useEffect(() => {
    if (maxQuantity != null && maxQuantity > 0) {
      setQuantity((q) => Math.min(q, maxQuantity));
    }
  }, [maxQuantity]);

  const pickupOnly = deliveryAreas.filter((a) => a.is_pickup);
  const deliveryOnly = deliveryAreas.filter((a) => !a.is_pickup);
  const cheapestDelivery = deliveryOnly.length ? Math.min(...deliveryOnly.map((a) => Number(a.fee))) : null;

  function changeQuantity(delta) {
    setQuantity((q) => {
      const next = Math.max(1, q + delta);
      return maxQuantity != null ? Math.min(next, Math.max(1, maxQuantity)) : next;
    });
  }

  function handleAddToCart() {
    setAddError('');
    if (hasVariants && !allAxesSelected) {
      setAddError(t('pd_select_options').replace('{options}', variantAxes.map((a) => t(ATTRIBUTE_LABEL_KEY[a.key]) || a.key).join(` ${t('about_and')} `)));
      return;
    }
    if (variantUnavailable) {
      setAddError(t('pd_combo_unavailable'));
      return;
    }
    if (availableToOrder === false) {
      setAddError(t('pd_item_oos_notify'));
      return;
    }
    addItem(product, quantity, matchedVariant);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  async function handleWishlist() {
    if (!user) { navigate('/login'); return; }
    setWishlistBusy(true);
    try {
      const { data } = await api.post(`/wishlist/${product.id}`);
      setWishlisted(data.data.wishlisted);
    } catch {
      // best-effort
    } finally {
      setWishlistBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-14 grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="aspect-square rounded-xl3 bg-white/70 shadow-glass animate-pulse" />
        <div className="space-y-4">
          <div className="h-4 w-1/3 bg-ink/10 rounded-full animate-pulse" />
          <div className="h-8 w-2/3 bg-ink/10 rounded-full animate-pulse" />
          <div className="h-24 bg-ink/10 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24 text-center">
        <Package className="w-10 h-10 mx-auto text-ink/25 mb-4" />
        <h1 className="text-xl font-display font-bold mb-2">{t('pd_not_found')}</h1>
        <Link to="/shop" className="text-secondary font-semibold">← {t('pd_back_to_shop')}</Link>
      </div>
    );
  }

  const availMeta = AVAILABILITY_META_KEY[availability] || AVAILABILITY_META_KEY.out_of_stock;

  return (
    <div className="relative overflow-hidden">
      <div className="absolute -top-20 -right-24 w-80 h-80 rounded-full bg-secondary/10 blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 -left-24 w-72 h-72 rounded-full bg-accent/10 blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-1/3 w-56 h-56 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
      <div className="max-w-6xl mx-auto px-6 py-10 relative">
      <div className="flex items-center gap-1.5 text-xs text-ink/40 mb-6">
        <Link to="/shop" className="hover:text-secondary">{t('nav_shop')}</Link>
        {product.category_name && (
          <>
            <ChevronRight className="w-3 h-3" />
            <Link to={`/shop?category_id=${product.category_id}`} className="hover:text-secondary">{product.category_name}</Link>
          </>
        )}
        <ChevronRight className="w-3 h-3" />
        <span className="text-ink/60 truncate">{product.name}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* Gallery */}
        <div>
          <div className="aspect-square rounded-xl3 overflow-hidden bg-brand-gradient-soft flex items-center justify-center mb-3">
            {images[activeImage] ? (
              <img src={images[activeImage].url} alt={images[activeImage].alt_text || product.name} className="w-full h-full object-contain" />
            ) : (
              <Package className="w-16 h-16 text-secondary/40" />
            )}
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto scrollbar-none">
              {images.map((img, i) => (
                <button
                  key={img.id || i}
                  onClick={() => setActiveImage(i)}
                  className={`shrink-0 w-16 h-16 rounded-xl2 overflow-hidden border-2 transition ${i === activeImage ? 'border-secondary' : 'border-transparent opacity-70'}`}
                >
                  <img src={img.url} alt="" className="w-full h-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          {product.brand && <p className="text-xs font-semibold text-secondary uppercase tracking-wide mb-1">{product.brand}</p>}
          <h1 className="text-2xl md:text-3xl font-display font-bold text-ink mb-3">{product.name}</h1>

          <div className="flex items-center gap-3 mb-4">
            <span className="text-2xl font-bold text-ink">N$ {price.toFixed(2)}</span>
            {compareAtPrice && <span className="text-base text-ink/40 line-through">N$ {compareAtPrice.toFixed(2)}</span>}
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${availMeta.className}`}>{t(availMeta.labelKey)}</span>
          </div>

          {product.description && <p className="text-ink/70 mb-6 leading-relaxed">{product.description}</p>}

          {variantAxes.map((axis) => (
            <div key={axis.key} className="mb-5">
              <p className="text-xs font-semibold text-ink/50 mb-2">{t(ATTRIBUTE_LABEL_KEY[axis.key]) || axis.key}</p>
              <div className="flex flex-wrap gap-2">
                {axis.values.map((value) => {
                  const active = selectedAttrs[axis.key] === value;
                  return (
                    <button
                      key={value}
                      onClick={() => setSelectedAttrs((prev) => ({ ...prev, [axis.key]: active ? undefined : value }))}
                      className={`px-4 py-2 rounded-full text-sm font-semibold border transition ${
                        active ? 'bg-brand-gradient text-white border-transparent shadow-glass' : 'border-ink/15 text-ink/70 hover:border-secondary/40'
                      }`}
                    >
                      {value}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="space-y-3 mb-5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-full border border-ink/10 overflow-hidden shrink-0">
                <button onClick={() => changeQuantity(-1)} className="w-10 h-10 flex items-center justify-center hover:bg-surface" aria-label={t('pd_decrease_qty')}>
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-semibold">{quantity}</span>
                <button onClick={() => changeQuantity(1)} className="w-10 h-10 flex items-center justify-center hover:bg-surface" aria-label={t('pd_increase_qty')}>
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              {maxQuantity != null && maxQuantity > 0 && maxQuantity <= 10 && (
                <span className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 text-xs font-bold">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {t('pd_only_x_left').replace('{n}', maxQuantity)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleAddToCart}
                disabled={availableToOrder === false || variantUnavailable}
                className={`flex-1 py-3.5 sm:py-3 rounded-full font-semibold shadow-glass transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                  added ? 'bg-emerald-500 text-white' : 'bg-brand-gradient text-white hover:opacity-90'
                }`}
              >
                {added ? <><Check className="w-4 h-4" /> {t('pd_added_to_cart')}</> : (availableToOrder === false || variantUnavailable) ? t('pd_out_of_stock') : t('product_add_to_cart')}
              </button>

              {user && (
                <button
                  onClick={handleWishlist}
                  disabled={wishlistBusy}
                  aria-label={wishlisted ? t('product_remove_wishlist') : t('product_add_wishlist')}
                  className="w-12 h-12 rounded-full glass-card flex items-center justify-center shrink-0 hover:bg-white transition"
                >
                  <Heart className={`w-5 h-5 transition-colors ${wishlisted ? 'fill-accent text-accent' : 'text-ink/50'}`} />
                </button>
              )}
            </div>
          </div>

          {addError && (
            <p className="flex items-center gap-1.5 text-sm text-red-600 mb-5"><AlertCircle className="w-4 h-4 shrink-0" /> {addError}</p>
          )}

          {(variantUnavailable || availableToOrder === false) && (
            <div className="mb-5">
              <StockRequestForm
                product={product}
                variantId={matchedVariant?.id}
                requestedAttributes={hasVariants ? selectedAttrs : null}
                user={user}
              />
            </div>
          )}

          {product.sourcing_type === 'on_order' && (
            <div className="glass-card p-4 mb-5 flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
              <p className="text-sm text-ink/70">
                {t('pd_on_order_note')}
              </p>
            </div>
          )}

          {(cheapestDelivery !== null || pickupOnly.length > 0) && (
            <div className="glass-card p-4 mb-5 space-y-2">
              {cheapestDelivery !== null && (
                <p className="flex items-center gap-2 text-sm text-ink/70">
                  <Truck className="w-4 h-4 text-secondary shrink-0" /> {t('pd_delivery_from').replace('{price}', cheapestDelivery.toFixed(2))}
                </p>
              )}
              {pickupOnly.length > 0 && (
                <p className="flex items-center gap-2 text-sm text-ink/70">
                  <MapPin className="w-4 h-4 text-secondary shrink-0" /> {t(pickupOnly.length > 1 ? 'pd_pickup_available_many' : 'pd_pickup_available_one').replace('{n}', pickupOnly.length)}
                </p>
              )}
            </div>
          )}

          {product.attributes && Object.keys(product.attributes).length > 0 && (
            <div className="glass-card p-5 mb-5">
              <h3 className="text-sm font-semibold text-ink mb-3">{t('pd_product_details')}</h3>
              <dl className="space-y-2">
                {Object.entries(product.attributes).map(([key, value]) => value && (
                  <div key={key} className="flex gap-3 text-sm">
                    <dt className="text-ink/45 w-36 shrink-0">{t(ATTRIBUTE_LABEL_KEY[key]) || key}</dt>
                    <dd className="text-ink/75">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {(product.sku || product.barcode) && (
            <p className="text-xs text-ink/35">
              {product.sku && <>{t('pd_sku')}: {product.sku}</>} {product.sku && product.barcode && ' · '} {product.barcode && <>{t('pd_barcode_isbn')}: {product.barcode}</>}
            </p>
          )}
        </div>
      </div>

      <ProductReviews productId={product.id} user={user} />

      {related.length > 0 ? (
        <div className="mt-16">
          <h2 className="text-lg font-display font-bold text-ink mb-5">{t('pd_you_may_also_like')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      ) : fallbackRelated.length > 0 && (
        <div className="mt-16">
          <h2 className="text-lg font-display font-bold text-ink mb-5">{t('pd_more_from_shop')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            {fallbackRelated.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      )}
      </div>
      <FloatingCartButton />
    </div>
  );
}
