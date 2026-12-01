import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Loader2, Inbox, Sparkles, Tag, ArrowRight, X, ShoppingBag, BookOpen, Shirt, Utensils, Home as HomeIcon, Leaf, Grid3x3 } from 'lucide-react';
import api from '../api/axios.js';
import ProductCard from '../Components/ProductCard.jsx';
import FloatingCartButton from '../Components/FloatingCartButton.jsx';
import { usePaginatedList } from '../hooks/usePaginatedList.js';
import { useLanguage } from '../context/LanguageContext.jsx';

const SORT_OPTIONS = [
  { value: '', labelKey: 'shop_sort_newest' },
  { value: 'price_asc', labelKey: 'shop_sort_price_asc' },
  { value: 'price_desc', labelKey: 'shop_sort_price_desc' },
  { value: 'name', labelKey: 'shop_sort_name' },
];

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
};
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.06 } } };

// A circle + label per top-level category, closer to how SHEIN/Amazon open
// their shop (a quick-scan row of round icons) than a plain pill list. No
// per-category photo exists yet (categories have no image field), so each
// gets a themed icon instead of a fabricated placeholder photo - matched by
// name for known categories, falling back to a generic bag icon for any
// admin-added one this list doesn't recognize.
const CATEGORY_ICON_META = {
  'Accessories': { icon: Tag, gradient: 'from-fuchsia-400 to-pink-500' },
  'Books': { icon: BookOpen, gradient: 'from-indigo-400 to-violet-500' },
  'Clothing': { icon: Shirt, gradient: 'from-sky-400 to-blue-500' },
  'Food': { icon: Utensils, gradient: 'from-amber-400 to-orange-500' },
  'Home & Lifestyle': { icon: HomeIcon, gradient: 'from-emerald-400 to-teal-500' },
  'Natural & Wellness': { icon: Leaf, gradient: 'from-lime-400 to-green-500' },
};
const DEFAULT_CATEGORY_ICON = { icon: ShoppingBag, gradient: 'from-secondary to-accent' };

function CategoryCircleRow({ categories, categoryId, onSelect, t }) {
  return (
    <div className="flex gap-5 overflow-x-auto pb-2 scrollbar-none">
      <button onClick={() => onSelect('')} className="shrink-0 flex flex-col items-center gap-1.5 w-16">
        <span className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-glass transition-transform ${!categoryId ? 'ring-2 ring-offset-2 ring-secondary scale-105' : ''} bg-ink`}>
          <Grid3x3 className="w-5 h-5" />
        </span>
        <span className={`text-[11px] font-semibold text-center leading-tight ${!categoryId ? 'text-secondary' : 'text-ink/60'}`}>{t('shop_all')}</span>
      </button>
      {categories.map((c) => {
        const meta = CATEGORY_ICON_META[c.name] || DEFAULT_CATEGORY_ICON;
        const Icon = meta.icon;
        const active = String(categoryId) === String(c.id);
        return (
          <button
            key={c.id}
            onClick={() => onSelect(active ? '' : String(c.id))}
            className="shrink-0 flex flex-col items-center gap-1.5 w-16"
          >
            <span className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-glass transition-transform bg-gradient-to-br ${meta.gradient} ${active ? 'ring-2 ring-offset-2 ring-secondary scale-105' : ''}`}>
              <Icon className="w-5 h-5" />
            </span>
            <span className={`text-[11px] font-semibold text-center leading-tight line-clamp-2 ${active ? 'text-secondary' : 'text-ink/60'}`}>{c.name}</span>
          </button>
        );
      })}
    </div>
  );
}

function ProductRow({ title, icon: Icon, products }) {
  if (products.length === 0) return null;
  return (
    <div className="mb-10">
      <div className="flex items-center gap-2 mb-4">
        <Icon className="w-4 h-4 text-secondary" />
        <h2 className="text-lg font-display font-bold text-ink">{title}</h2>
      </div>
      <div className="flex gap-4 overflow-x-auto scrollbar-none pb-2">
        {products.map((p) => (
          <div key={p.id} className="shrink-0 w-44 sm:w-52">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Shop() {
  const { t } = useLanguage();
  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('');
  const [onSale, setOnSale] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const [newArrivals, setNewArrivals] = useState([]);
  const [featured, setFeatured] = useState([]);

  useEffect(() => {
    api.get('/categories', { params: { type: 'product' } }).then((r) => setCategories(r.data?.data?.items || [])).catch(() => {});
    api.get('/products', { params: { is_new: 1, limit: 10 } }).then((r) => setNewArrivals(r.data?.data?.items || [])).catch(() => {});
    // Real selection (admin flag backfilled by views/purchases), never a
    // hardcoded list — see Product::featured() and the spec's own wording.
    api.get('/products/featured', { params: { limit: 10 } }).then((r) => setFeatured(r.data?.data?.items || [])).catch(() => {});
  }, []);

  const topCategories = useMemo(() => categories.filter((c) => !c.parent_id), [categories]);
  const subCategories = useMemo(() => categories.filter((c) => String(c.parent_id) === String(categoryId)), [categories, categoryId]);

  const params = useMemo(() => ({
    search: search || undefined,
    category_id: categoryId || undefined,
    sort: sort || undefined,
    on_sale: onSale ? 1 : undefined,
    min_price: minPrice || undefined,
    max_price: maxPrice || undefined,
  }), [search, categoryId, sort, onSale, minPrice, maxPrice]);

  const { items, loading, loadingMore, hasMore, loadMore } = usePaginatedList('/products', params, 16);

  const isFiltering = Boolean(search || categoryId || sort || onSale || minPrice || maxPrice);

  return (
    <div className="min-h-screen bg-surface bg-dot-grid relative overflow-hidden">
      {/* No hero section (redesign spec: "open directly into the
          product-shopping experience") - just a working search bar,
          functional rather than decorative, right above the products.
          Soft background blobs only (bug report: "decorate even the
          background... things must look beautiful") - same pattern as
          Home.jsx/BibleStudies.jsx, never interactive (pointer-events-none). */}
      <div className="absolute -top-24 -right-20 w-80 h-80 rounded-full bg-secondary/10 blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 -left-24 w-72 h-72 rounded-full bg-accent/10 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-64 h-64 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
      <div className="px-3 sm:px-4 lg:px-6 pt-8 pb-10 relative">
        <motion.form
          initial="hidden" animate="visible" variants={fadeUp}
          onSubmit={(e) => e.preventDefault()}
          className="relative max-w-xl mx-auto mb-8"
        >
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-ink/40" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('shop_search_placeholder')}
            className="w-full pl-11 pr-10 py-3.5 rounded-full border border-ink/10 bg-white shadow-glass focus:outline-none focus:ring-2 focus:ring-secondary text-sm"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label={t('generic_clear_search')}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-surface flex items-center justify-center text-ink/40 hover:text-ink"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </motion.form>

        {!isFiltering && (
          <ProductRow title={t('shop_new_arrivals')} icon={Sparkles} products={newArrivals} />
        )}

        {/* Category row - a circle + label per category (SHEIN/Amazon-style
            quick scan) instead of plain text pills. */}
        <div className="mb-4">
          <CategoryCircleRow categories={topCategories} categoryId={categoryId} onSelect={setCategoryId} t={t} />
          {subCategories.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1 mt-2 scrollbar-none">
              {subCategories.map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => setCategoryId(String(sub.id))}
                  className="shrink-0 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-surface text-ink/60 border border-ink/10 hover:border-secondary/40"
                >
                  {sub.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-8">
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="px-4 py-2 rounded-full border border-ink/10 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-secondary">
            {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.labelKey)}</option>)}
          </select>
          <input
            type="number" min="0" value={minPrice} onChange={(e) => setMinPrice(e.target.value)}
            placeholder={t('shop_min_price')} className="w-24 px-3 py-2 rounded-full border border-ink/10 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-secondary"
          />
          <input
            type="number" min="0" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)}
            placeholder={t('shop_max_price')} className="w-24 px-3 py-2 rounded-full border border-ink/10 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-secondary"
          />
          <button
            onClick={() => setOnSale((v) => !v)}
            className={`px-4 py-2 rounded-full text-xs font-bold transition ${onSale ? 'bg-accent text-white shadow-glass' : 'bg-white text-ink/70 border border-ink/10'}`}
          >
            {t('shop_on_sale')}
          </button>
          {isFiltering && (
            <button
              onClick={() => { setSearch(''); setCategoryId(''); setSort(''); setOnSale(false); setMinPrice(''); setMaxPrice(''); }}
              className="text-xs font-semibold text-secondary"
            >
              {t('shop_clear_filters')}
            </button>
          )}
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5 sm:gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="rounded-xl3 overflow-hidden bg-white/70 shadow-glass animate-pulse">
                <div className="aspect-[4/5] bg-ink/10" />
                <div className="p-2.5 space-y-2"><div className="h-3 w-2/3 bg-ink/10 rounded-full" /><div className="h-4 w-1/2 bg-ink/10 rounded-full" /></div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center text-center py-20">
            <div className="w-16 h-16 rounded-full bg-brand-gradient-soft flex items-center justify-center mb-4">
              <Inbox className="w-7 h-7 text-secondary" />
            </div>
            <h3 className="font-display font-semibold text-lg text-ink mb-1">{t('shop_no_products')}</h3>
            <p className="text-ink/50 text-sm">{t('shop_try_different')}</p>
          </div>
        ) : (
          <>
            {/* Featured sits after a couple of full rows of normal
                products, not pinned at the very top — spec: "not
                necessarily always at the very top." 12 divides evenly by
                the 2/3/4/6-column breakpoints so this first chunk fills
                complete rows instead of leaving a half-empty row right
                before Featured (exactly the "dead space" the denser grid
                must avoid); only the 5-column breakpoint gets a trailing
                partial row, which reads as a normal end-of-section edge
                rather than a gap. Only when browsing, not on a filtered/
                search result, same as New Arrivals above. */}
            <motion.div initial="hidden" animate="visible" variants={stagger} className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5 sm:gap-4 mb-8">
              {items.slice(0, 12).map((p) => (
                <motion.div key={p.id} variants={fadeUp}><ProductCard product={p} /></motion.div>
              ))}
            </motion.div>

            {!isFiltering && <ProductRow title={t('shop_featured')} icon={Tag} products={featured} />}

            {items.length > 12 && (
              <motion.div initial="hidden" animate="visible" variants={stagger} className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5 sm:gap-4">
                {items.slice(12).map((p) => (
                  <motion.div key={p.id} variants={fadeUp}><ProductCard product={p} /></motion.div>
                ))}
              </motion.div>
            )}
            {hasMore && (
              <div className="flex justify-center mt-10">
                <button
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="px-6 py-3 rounded-full glass-card font-semibold text-sm disabled:opacity-60 flex items-center gap-2"
                >
                  {loadingMore && <Loader2 className="w-4 h-4 animate-spin" />}
                  {loadingMore ? t('generic_loading') : t('generic_load_more')}
                  {!loadingMore && <ArrowRight className="w-3.5 h-3.5" />}
                </button>
              </div>
            )}
          </>
        )}
      </div>
      <FloatingCartButton />
    </div>
  );
}
