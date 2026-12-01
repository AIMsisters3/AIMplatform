import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { SearchIcon } from 'lucide-react';
import api from '../api/axios.js';
import ContentCard from '../Components/ContentCard.jsx';
import ProductCard from '../Components/ProductCard.jsx';
import ContentViewerModal from '../Components/ContentViewerModal.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function SearchResults() {
  const { t } = useLanguage();
  const [params] = useSearchParams();
  const q = params.get('q') || '';
  const [results, setResults] = useState({ content: [], products: [] });
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(null);

  useEffect(() => {
    if (q.trim().length < 2) {
      setResults({ content: [], products: [] });
      return;
    }
    setLoading(true);
    api.get('/search', { params: { q, limit: 24 } })
      .then((r) => setResults({ content: r.data?.data?.content || [], products: r.data?.data?.products || [] }))
      .catch(() => setResults({ content: [], products: [] }))
      .finally(() => setLoading(false));
  }, [q]);

  const totalResults = results.content.length + results.products.length;

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-14">
      <h1 className="text-3xl font-bold mb-2">{t('search_title')}</h1>
      <p className="text-ink/60 mb-10">
        {q ? <>{t('search_showing_for')} <span className="font-semibold text-ink">"{q}"</span></> : t('search_enter_term')}
      </p>

      {loading ? (
        <p className="text-ink/50">{t('search_searching')}</p>
      ) : q.trim().length < 2 ? (
        <div className="glass-card p-10 text-center text-ink/50">
          <SearchIcon className="w-10 h-10 mx-auto text-ink/20 mb-3" />
          {t('search_min_chars')}
        </div>
      ) : totalResults === 0 ? (
        <div className="glass-card p-10 text-center text-ink/50">
          {t('search_no_results').replace('{q}', q)}
        </div>
      ) : (
        <div className="space-y-12">
          {results.content.length > 0 && (
            <section>
              <h2 className="font-display font-semibold text-xl mb-5">{t('search_content_count').replace('{n}', results.content.length)}</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                {results.content.map((item) => <ContentCard key={`c-${item.id}`} item={item} onClick={() => setActive(item)} />)}
              </div>
            </section>
          )}

          {results.products.length > 0 && (
            <section>
              <h2 className="font-display font-semibold text-xl mb-5">{t('search_shop_count').replace('{n}', results.products.length)}</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
                {results.products.map((p) => <ProductCard key={`p-${p.id}`} product={p} />)}
              </div>
            </section>
          )}
        </div>
      )}

      {active && <ContentViewerModal item={active} onClose={() => setActive(null)} />}
    </div>
  );
}
