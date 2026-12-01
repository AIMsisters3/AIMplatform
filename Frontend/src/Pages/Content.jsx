import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, HeartPulse, Shirt,
  ScrollText, PlayCircle, FileText, Headphones, Inbox,
  Sparkles, Image as ImageIcon, Loader2, X, Eye, MessageCircle, LayoutGrid, Heart, ChevronDown,
} from 'lucide-react';
import api from '../api/axios.js';
import ContentViewerModal from '../Components/ContentViewerModal.jsx';
import LiveNowStrip from '../Components/LiveNowStrip.jsx';
import ScrollHintRow from '../Components/ScrollHintRow.jsx';
import { getItemKind, getYouTubeEmbed } from '../utils/mediaKind.js';
import { formatRelativeDate, formatDuration, formatCount } from '../utils/formatters.js';
import { usePaginatedList } from '../hooks/usePaginatedList.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import contentBg from '../assets/content_bg.png';
import heroGirl from '../assets/hero-girl.png';
import logo from '../assets/lg.png';

// The system only ever offers these four content categories (migration
// 019 narrowed it to the three Reforms; migration 020 re-added Prophecy)
// — matched here by name so each gets its own icon/color rather than
// the generic fallback.
const CATEGORY_META = {
  'Dress Reform':      { icon: Shirt, bg: 'bg-orange-100', text: 'text-orange-600' },
  'Health Reform':     { icon: HeartPulse, bg: 'bg-emerald-100', text: 'text-emerald-600' },
  'Spiritual Reform':  { icon: Sparkles, bg: 'bg-purple-100', text: 'text-purple-600' },
  'Prophecy':          { icon: ScrollText, bg: 'bg-rose-100', text: 'text-rose-600' },
};

const CATEGORY_ORDER = ['Dress Reform', 'Health Reform', 'Spiritual Reform', 'Prophecy'];
const EXCLUDED_CATEGORIES = [];

// Categories are admin-managed, so their exact names can't be relied on to
// match CATEGORY_META above (an admin can rename "Children Ministry" to
// "Children", or add a brand-new category CATEGORY_META has never heard
// of). Any category without a curated entry still gets a real color from
// this rotating palette, keyed by its id so a given category's color stays
// stable across reloads — rather than the flat, colorless fallback that
// made unmatched categories look broken/unstyled next to the curated ones.
const FALLBACK_PALETTE = [
  { bg: 'bg-amber-100', text: 'text-amber-600' },
  { bg: 'bg-teal-100', text: 'text-teal-600' },
  { bg: 'bg-indigo-100', text: 'text-indigo-600' },
  { bg: 'bg-fuchsia-100', text: 'text-fuchsia-600' },
  { bg: 'bg-lime-100', text: 'text-lime-600' },
  { bg: 'bg-cyan-100', text: 'text-cyan-600' },
];

function fallbackMetaFor(cat) {
  return { icon: ScrollText, tagline: '', ...FALLBACK_PALETTE[cat.id % FALLBACK_PALETTE.length] };
}

// Drives how many "Latest Content" cards render before the Popular This
// Week strip: exactly one full row on each breakpoint (spec: "after at
// least 1 row" on desktop, "after 1-2 rows" on mobile) — a single fixed
// item count can't satisfy both, since mobile shows 1 card per row and
// desktop shows 4, so this actually has to know the current breakpoint
// rather than just slicing the same array length for everyone.
function useIsMobile(breakpointPx = 640) {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < breakpointPx
  );
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpointPx - 1}px)`);
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [breakpointPx]);
  return isMobile;
}

function LogoSpinner({ label }) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16">
      <img
        src={logo}
        alt=""
        className="w-20 h-20 rounded-full object-cover shadow-glass animate-spin"
        style={{ animationDuration: '1.1s' }}
      />
      <p className="text-xs text-ink/40 font-medium">{label || t('generic_loading')}</p>
    </div>
  );
}

function sortCategories(categories) {
  return [...categories]
    .filter((c) => !EXCLUDED_CATEGORIES.includes(c.name.trim().toLowerCase()))
    .sort((a, b) => {
      const ai = CATEGORY_ORDER.indexOf(a.name);
      const bi = CATEGORY_ORDER.indexOf(b.name);
      if (ai !== -1 && bi !== -1) return ai - bi;
      if (ai !== -1) return -1;
      if (bi !== -1) return 1;
      return a.name.localeCompare(b.name);
    });
}

const KIND_ICON = { video: PlayCircle, pdf: FileText, audio: Headphones };
const KIND_LABEL_KEY = { video: 'kind_watch', pdf: 'kind_read', audio: 'kind_listen', article: 'kind_read' };

// "Browse by Type" chips — per spec, the only content types displayed
// and used for filtering on this page are Video, Poster, and Audio.
// 'Poster' maps to media_type 'image' (a single cover image, no separate
// video/audio file) - other media_library types (short_film, interview,
// music) still exist and remain visible/playable, just without their
// own dedicated filter chip; clicking an already-active chip clears it,
// same as before, so no separate "All" option is needed.
const TYPE_FILTERS = [
  { value: '', labelKey: 'content_type_all', icon: LayoutGrid },
  { value: 'video', labelKey: 'content_type_video', icon: PlayCircle },
  { value: 'image', labelKey: 'content_type_poster', icon: ImageIcon },
  { value: 'audio,music', labelKey: 'content_type_audio', icon: Headphones },
];

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};
const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const dateVal = (d) => (d ? new Date(d).getTime() : 0);

function FeaturedCard({ item, onClick }) {
  const { t } = useLanguage();
  const kind = getItemKind(item);
  const KindIcon = KIND_ICON[kind] || FileText;
  const [thumbnailBroken, setThumbnailBroken] = useState(false);
  const duration = (kind === 'video' || kind === 'audio') ? formatDuration(item.duration_seconds) : null;
  const relativeDate = formatRelativeDate(item.publish_date || item.created_at);

  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -6 }}
      onClick={onClick}
      className="glass-card overflow-hidden cursor-pointer group"
    >
      <div className="relative aspect-video bg-brand-gradient-soft overflow-hidden">
        {item.thumbnail && !thumbnailBroken ? (
          <img
            src={item.thumbnail}
            alt={item.title}
            loading="lazy"
            decoding="async"
            onError={() => setThumbnailBroken(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-3xl brand-gradient-text font-display font-bold">AIM</span>
          </div>
        )}
        {/* Action/type badge — upper-right corner of the card (spec), not
            underneath it. */}
        <span className="absolute top-2 right-2 flex items-center gap-1 pl-1.5 pr-2.5 py-1 rounded-full bg-brand-gradient shadow-glass text-white text-[11px] font-semibold">
          <KindIcon className="w-3 h-3" />
          {KIND_LABEL_KEY[kind] ? t(KIND_LABEL_KEY[kind]) : t('kind_view')}
        </span>
        {duration && (
          <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/75 text-white text-[11px] font-semibold tabular-nums">
            {duration}
          </span>
        )}
      </div>
      <div className="p-4">
        <h3 className="font-display font-semibold text-sm leading-snug mb-1 line-clamp-1">{item.title}</h3>
        <p className="text-xs text-ink/50 line-clamp-2 mb-1">{item.description}</p>
        {/* Views • comments • likes, all on one line - icon-only, no
            "views"/"comments"/"likes" words. Duration lives only on the
            thumbnail badge above now, not duplicated here too. */}
        <div className="flex items-center flex-wrap gap-x-1.5 gap-y-1 text-[11px] text-ink/45">
          {item.views !== undefined && (
            <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {formatCount(item.views)}</span>
          )}
          {item.comments_count !== undefined && (
            <>
              {item.views !== undefined && <span className="text-ink/25">&bull;</span>}
              <span className="flex items-center gap-1"><MessageCircle className="w-3 h-3" /> {formatCount(item.comments_count)}</span>
            </>
          )}
          {item.likes_count !== undefined && (
            <>
              {(item.views !== undefined || item.comments_count !== undefined) && <span className="text-ink/25">&bull;</span>}
              <span className="flex items-center gap-1"><Heart className="w-3 h-3" /> {formatCount(item.likes_count)}</span>
            </>
          )}
          {relativeDate && (
            <>
              {(item.views !== undefined || item.comments_count !== undefined || item.likes_count !== undefined) && <span className="text-ink/25">&bull;</span>}
              <span>{relativeDate}</span>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function PopularItem({ item, rank, onClick }) {
  const [thumbnailBroken, setThumbnailBroken] = useState(false);
  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -4 }}
      onClick={onClick}
      className="relative shrink-0 w-36 cursor-pointer group"
    >
      <div className="absolute -top-2 -left-2 z-10 w-7 h-7 rounded-full bg-brand-gradient text-white text-xs font-bold flex items-center justify-center shadow-glass">
        {rank}
      </div>
      <div className="h-44 rounded-xl2 overflow-hidden bg-brand-gradient-soft shadow-glass">
        {item.thumbnail && !thumbnailBroken ? (
          <img
            src={item.thumbnail}
            alt={item.title}
            loading="lazy"
            decoding="async"
            onError={() => setThumbnailBroken(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-xl brand-gradient-text font-display font-bold">AIM</span>
          </div>
        )}
      </div>
      <p className="text-xs font-semibold text-ink mt-2 line-clamp-1">{item.title}</p>
    </motion.div>
  );
}

export default function Content() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { language, t } = useLanguage();

  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [mediaType, setMediaType] = useState('');
  const [activeItem, setActiveItem] = useState(null);

  const [featuredItems, setFeaturedItems] = useState([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [popularItems, setPopularItems] = useState([]);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const isMobile = useIsMobile();

  // Hero reel - the newest videos, rotating by themselves like a quiet,
  // muted advertisement rather than a static banner. Fetched once
  // (newest-first is already Content::all()'s default order, so no
  // explicit sort param is needed); never re-fetched on filter changes,
  // same reasoning as Popular This Week above - this is "what's new
  // site-wide", not a reflection of whatever the visitor is filtering by.
  const [heroVideos, setHeroVideos] = useState([]);
  const [heroIndex, setHeroIndex] = useState(0);

  // Every eligible published item — media_library section only (Bible
  // Studies/Devotions/News/Gallery/Kids/Songs each have their own
  // dedicated destination and shouldn't also duplicate into this feed).
  // Real server-side pagination via usePaginatedList, same pattern as
  // Gallery/News/Devotions - resets to page 1 whenever a filter changes,
  // so a filter change can never show a stale/duplicated page of results.
  const feedParams = useMemo(() => ({
    section: 'media_library',
    search: search || undefined,
    category_id: categoryId || undefined,
    language,
    media_type: mediaType || undefined,
  }), [search, categoryId, language, mediaType]);
  const { items, loading, loadingMore, hasMore, loadMore } = usePaginatedList('/content', feedParams, 24);

  useEffect(() => {
    api.get('/categories', { params: { type: 'content' } })
      .then((r) => setCategories(sortCategories(r.data?.data?.items || [])))
      .catch(() => setCategories([]));
    // Popular This Week reflects genuine site-wide activity (real,
    // deduplicated views in the last 7 days, min. 10 - see
    // Content::popularThisWeek()) rather than whatever the visitor
    // happens to currently be filtering by, so it's fetched once, not
    // re-fetched on every filter change. Stays empty (section hidden)
    // when nothing has reached the threshold yet - never backfilled
    // with lower-view items to avoid showing an empty/misleading list.
    api.get('/content/popular', { params: { section: 'media_library', limit: 12 } })
      .then((r) => setPopularItems(r.data?.data?.items || []))
      .catch(() => setPopularItems([]));
    // Fetches more than the 4 the reel actually shows, then keeps only
    // directly-uploaded video files (plain <video>, instant playback) -
    // a YouTube link reloads its player from scratch on every switch,
    // which needs a moment to buffer before anything's even visible, so
    // it never looked like real footage in a few-second rotation. Asking
    // for more up front means there's still a good chance of finding 4
    // real uploads even if some of the newest videos happen to be
    // YouTube links.
    api.get('/content', { params: { section: 'media_library', media_type: 'video', limit: 20 } })
      .then((r) => {
        const items = r.data?.data?.items || [];
        const directUploads = items.filter((item) =>
          !getYouTubeEmbed(item.media_url) && /\.(mp4|webm|ogg|mov)(\?|$)/i.test(item.media_url || '')
        );
        setHeroVideos(directUploads.slice(0, 4));
      })
      .catch(() => setHeroVideos([]));
  }, []);

  // Advances to the next newest video on its own every few seconds -
  // real playback of each one, not just its thumbnail - stays put (no
  // interval at all) when there's zero or one to rotate through, so a
  // single video never "flickers" by re-animating into itself.
  useEffect(() => {
    if (heroVideos.length < 2) return undefined;
    const interval = setInterval(() => {
      setHeroIndex((i) => (i + 1) % heroVideos.length);
    }, 7000);
    return () => clearInterval(interval);
  }, [heroVideos.length]);

  // Every entry in heroVideos is already filtered to a direct upload
  // above, so this is always a plain <video> - never the YouTube-embed
  // branch the render below still keeps for a single thumbnail fallback.
  const activeHeroVideo = heroVideos[heroIndex] || null;

  // Featured Content is its own real server query (never derived from
  // whatever happens to be on the current feed page) - only items an
  // admin explicitly marked is_featured=1 ever appear here, and if none
  // match the active filters, the section simply doesn't render (no
  // fallback to showing non-featured items).
  useEffect(() => {
    setFeaturedLoading(true);
    api.get('/content', { params: { ...feedParams, featured: 1, limit: 4 } })
      .then((r) => setFeaturedItems(r.data?.data?.items || []))
      .catch(() => setFeaturedItems([]))
      .finally(() => setFeaturedLoading(false));
  }, [feedParams]);

  useEffect(() => {
    const slug = searchParams.get('item');
    if (!slug) return;
    api.get(`/content/${slug}`)
      .then((r) => { if (r.data?.data?.item) setActiveItem(r.data.data.item); })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Popular This Week must appear after at least one row of regular
  // content, never at the very top — mobile shows 1 card/row (spec:
  // show it after 1-2 rows), desktop now scales up to 5 cards/row on
  // wide screens, so this has to match that widest column count or the
  // row leaves a visible gap on the side exactly where the grid simply
  // ran out of sliced items to fill it.
  const popularLeadCount = isMobile ? 2 : 5;
  const leadItems = items.slice(0, popularLeadCount);
  const restItems = items.slice(popularLeadCount);

  function openItem(item) {
    setActiveItem(item);
    setSearchParams({ item: item.slug }, { replace: true });
  }

  function closeItem() {
    setActiveItem(null);
    setSearchParams({}, { replace: true });
  }

  return (
    <div className="min-h-screen bg-surface bg-dot-grid">
    {/* Hero band — kept compact (per spec) so the browsing area starts
        sooner. Background is the newest videos rotating by themselves,
        muted, like a quiet ad reel - clicking it opens that video, same
        as clicking its card anywhere else on this page. Falls back to
        the plain gradient/pattern (no hero video loaded yet, or there
        are none) so nothing looks broken before the fetch resolves. */}
<section className="relative overflow-hidden bg-gradient-to-br from-secondary via-[#6B3FE0] to-primary h-auto pb-8 lg:h-[calc(100vh-4.5rem)] lg:pb-0">
  <div className="absolute inset-0 opacity-20 mix-blend-soft-light" style={{ backgroundImage: `url(${contentBg})`, backgroundSize: 'cover', backgroundPosition: 'center' }} />

  {/* Structurally absent whenever a hero video is active, not just
      covered by it - mode="wait" below fully unmounts the outgoing
      video before mounting the next one, so during that rotation gap
      nothing was covering this image and it flashed through every few
      seconds even while videos were actively playing. */}
  {!activeHeroVideo && (
    <motion.img
      src={heroGirl}
      alt=""
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.6, delay: 0.15 }}
      className="hidden lg:block absolute -bottom-3 right-6 h-[220px] xl:h-[250px] w-auto pointer-events-none z-0"
    />
  )}

  <AnimatePresence>
    {activeHeroVideo && (
      <motion.div
        key={activeHeroVideo.id}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.6 }}
        onClick={() => openItem(activeHeroVideo)}
        className="absolute inset-0 z-[1] cursor-pointer"
      >
        {activeHeroVideo.media_url ? (
          <video
            src={activeHeroVideo.media_url}
            autoPlay muted loop playsInline
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
        ) : activeHeroVideo.thumbnail ? (
          <img src={activeHeroVideo.thumbnail} alt="" className="absolute inset-0 w-full h-full object-cover" />
        ) : null}
        {/* Darkens the reel just enough to keep the title/tagline/search
            above it readable, without hiding the footage underneath -
            lighter than the first pass, and ink/secondary-weighted
            rather than primary (the brand blue), which read as "too
            blue" tinting the whole reel. */}
        <div className="absolute inset-0 bg-gradient-to-br from-ink/45 via-secondary/35 to-primary/20" />
      </motion.div>
    )}
  </AnimatePresence>

  <div className="relative z-10 max-w-7xl mx-auto px-6 pt-8 sm:pt-9 lg:pt-0 lg:h-full lg:flex lg:flex-col lg:justify-center">
    {/* pr- reserves room for the corner search button below (w-11 +
        its own right offset) so the "Now Showing" caption's text can
        never render underneath it, on any screen size. Vertically
        centered + scaled up at lg+ now that the hero fills the whole
        screen there - pinned at the top with the same small type as
        the old 380px band left most of the banner looking empty. */}
    <motion.div initial="hidden" animate="visible" variants={fadeUp} className="max-w-lg lg:max-w-2xl pr-16 sm:pr-20 lg:pr-0">
      <div className="flex items-center gap-3 mb-2 lg:mb-4">
        <span className="w-9 h-9 sm:w-11 sm:h-11 lg:w-16 lg:h-16 rounded-2xl bg-white/15 flex items-center justify-center shrink-0 shadow-glass">
          <PlayCircle className="w-5 h-5 sm:w-6 sm:h-6 lg:w-9 lg:h-9 text-white" />
        </span>
        <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-7xl font-display font-extrabold text-white leading-none tracking-tight break-words">
          {t('nav_content')}
        </h1>
      </div>

      <p className="font-display italic text-sm sm:text-base md:text-lg lg:text-2xl font-semibold text-white/90">
        {t('content_hero_tagline')}
      </p>

      {/* "Now showing" caption for the reel - its own AnimatePresence so
          the caption fades with the same timing as the video behind it,
          not independently. */}
      <AnimatePresence mode="wait">
        {activeHeroVideo && (
          <motion.button
            key={activeHeroVideo.id}
            type="button"
            onClick={() => openItem(activeHeroVideo)}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.4 }}
            className="mt-4 lg:mt-7 flex items-center gap-2 text-left"
          >
            <span className="shrink-0 px-2 py-0.5 lg:px-3 lg:py-1.5 rounded-full bg-white/20 text-white text-[10px] lg:text-sm font-bold uppercase tracking-wide">
              {t('content_now_showing')}
            </span>
            <span className="text-white/90 text-sm lg:text-lg font-medium line-clamp-1">{activeHeroVideo.title}</span>
          </motion.button>
        )}
      </AnimatePresence>
    </motion.div>
  </div>

  {/* Search - icon-only, expands on click, tucked in the hero's own
      bottom-right corner on every screen size (not a full-width bar any
      more, and not mobile-only) so it sits over the reel without
      competing with it for space. */}
  <div className="absolute z-20 bottom-4 right-4 sm:bottom-6 sm:right-6 max-w-[calc(100vw-2rem)]">
    <AnimatePresence mode="wait" initial={false}>
      {mobileSearchOpen ? (
        <motion.form
          key="expanded"
          onSubmit={(e) => e.preventDefault()}
          // Plain numbers, not a CSS min()/calc() string - framer-motion
          // animates a numeric width reliably; a complex CSS function
          // value doesn't interpolate smoothly and was leaving the bar
          // visibly mid-transition. 272px comfortably fits "Search
          // content..." + the close button and still clears a 320px-wide
          // screen's edges given this wrapper's own max-width above.
          initial={{ width: 44, opacity: 0 }}
          animate={{ width: 272, opacity: 1 }}
          exit={{ width: 44, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="relative overflow-hidden max-w-full"
        >
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-ink/40" />
          <input
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onBlur={() => { if (!search) setMobileSearchOpen(false); }}
            placeholder={t('content_search_placeholder')}
            className="w-full pl-11 pr-11 py-3 rounded-full border-0 bg-white shadow-glass focus:outline-none focus:ring-2 focus:ring-secondary text-sm"
          />
          <button
            type="button"
            onClick={() => { setSearch(''); setMobileSearchOpen(false); }}
            aria-label={t('content_close_search')}
            className="absolute right-1.5 top-1.5 bottom-1.5 w-8 rounded-full bg-surface flex items-center justify-center text-ink/50"
          >
            <X className="w-4 h-4" />
          </button>
        </motion.form>
      ) : (
        <motion.button
          key="icon"
          type="button"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setMobileSearchOpen(true)}
          aria-label={t('content_open_search')}
          className="w-11 h-11 rounded-full bg-white shadow-glass flex items-center justify-center text-secondary shrink-0"
        >
          <Search className="w-5 h-5" />
        </motion.button>
      )}
    </AnimatePresence>
  </div>

  {/* The hero now fills the whole screen at lg+, so without this a
      visitor has no way to tell there's more below the fold - a plain
      bouncing chevron is the universal "keep going" cue (same idea as
      a carousel's own scroll hint elsewhere on the site). Only shown at
      lg+ since the mobile/tablet hero is already short enough that the
      grid below is visible without scrolling. */}
  <motion.div
    animate={{ y: [0, 8, 0] }}
    transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
    className="hidden lg:flex absolute bottom-6 left-1/2 -translate-x-1/2 z-10 flex-col items-center gap-1 text-white/80 pointer-events-none"
  >
    <span className="text-xs font-semibold uppercase tracking-wide">{t('content_scroll')}</span>
    <ChevronDown className="w-5 h-5" />
  </motion.div>
</section>

      <div className="px-4 sm:px-6 lg:px-8 py-10">
        <LiveNowStrip endpoint="/content" onItemClick={openItem} />

        {/* Browse navigation area. Browse by Category always shows, every
            category, until one is actually picked - at that point it
            collapses down to just "All" + the chosen one (re-pressing
            either brings every category back), and Browse by Type
            appears alongside it for the first time, icon-only (no text
            labels - it's a secondary, supporting filter once you've
            already narrowed by category, not a second equally-weighted
            row of buttons). Picking "All" again removes it. */}
        <motion.div initial="hidden" animate="visible" variants={fadeUp} className="mb-10">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
            {categoryId !== '' && (
              <div className="flex gap-2 order-2 lg:order-1">
                {TYPE_FILTERS.map((filter) => {
                  const active = mediaType === filter.value;
                  return (
                    <button
                      key={filter.labelKey}
                      onClick={() => setMediaType(active ? '' : filter.value)}
                      aria-label={t(filter.labelKey)}
                      title={t(filter.labelKey)}
                      className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition ${
                        active ? 'bg-brand-gradient text-white shadow-glass' : 'bg-white text-ink/70 border border-ink/10 hover:border-secondary/40'
                      }`}
                    >
                      <filter.icon className="w-4 h-4" />
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex-1 lg:max-w-md order-1 lg:order-2">
              <h2 className="text-lg font-display font-bold text-ink mb-4">{t('content_browse_by_category')}</h2>
              {/* One row always, even on bigger screens - no wrapping into
                  a second row. ScrollHintRow shows a small fading arrow
                  at the right edge whenever there's more to scroll to,
                  so a narrow screen (or just a long category list) never
                  leaves a visitor wondering whether there's more here. */}
              <ScrollHintRow className="gap-2.5 pb-2">
                <button
                  onClick={() => setCategoryId('')}
                  className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2 sm:px-4 rounded-full text-xs font-semibold transition whitespace-nowrap ${
                    categoryId === '' ? 'bg-brand-gradient text-white shadow-glass' : 'bg-white text-ink/70 border border-ink/10 hover:border-secondary/40'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> {t('shop_all')}
                </button>
                {(categoryId === '' ? categories : categories.filter((cat) => String(cat.id) === categoryId)).map((cat) => {
                  const meta = CATEGORY_META[cat.name] || fallbackMetaFor(cat);
                  const Icon = meta.icon;
                  const active = categoryId === String(cat.id);
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setCategoryId(active ? '' : String(cat.id))}
                      className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2 sm:px-4 rounded-full text-xs font-semibold transition whitespace-nowrap ${
                        active ? 'bg-brand-gradient text-white shadow-glass' : `${meta.bg} ${meta.text} hover:shadow-glass`
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 ${active ? 'text-white' : ''}`} />
                      {cat.name}
                    </button>
                  );
                })}
              </ScrollHintRow>
            </div>
          </div>
        </motion.div>

        {loading ? (
          <LogoSpinner label={t('content_loading')} />
        ) : items.length === 0 ? (
          <motion.div initial="hidden" animate="visible" variants={fadeUp} className="flex flex-col items-center text-center py-20">
            <div className="w-16 h-16 rounded-full bg-brand-gradient-soft flex items-center justify-center mb-4">
              <Inbox className="w-7 h-7 text-secondary" />
            </div>
            <h3 className="font-display font-semibold text-lg text-ink mb-1">{t('content_no_content')}</h3>
            <p className="text-ink/50 text-sm mb-5 max-w-xs">{t('content_try_different')}</p>
            <button
              onClick={() => { setSearch(''); setCategoryId(''); setMediaType(''); }}
              className="px-5 py-2.5 rounded-full bg-brand-gradient text-white text-sm font-semibold shadow-glass"
            >
              {t('content_reset_filters')}
            </button>
          </motion.div>
        ) : (
          <>
            {/* Featured Content — only ever items an admin explicitly marked
                Featured; the whole section is omitted (not filled in with
                non-featured items) when none match. */}
            {!featuredLoading && featuredItems.length > 0 && (
              <div className="mb-10">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-display font-bold text-ink">{t('home_featured_content')}</h2>
                </div>
                <motion.div
                  key={`featured-${search}-${categoryId}-${language}-${mediaType}`}
                  className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5"
                  initial="hidden" animate="visible" variants={staggerContainer}
                >
                  {featuredItems.map((item) => (
                    <FeaturedCard key={item.id} item={item} onClick={() => openItem(item)} />
                  ))}
                </motion.div>
              </div>
            )}

            {/* Latest Content — the actual browsable, paginated feed: latest
                published first, every filter/search combination narrows this
                same list, and Load More fetches the next real page from the
                server rather than ever re-deriving/duplicating what's shown
                above. Split into a lead row + the rest so Popular This Week
                (below) never appears at the very top of the page. */}
            <div className="mb-10">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-display font-bold text-ink">{t('content_latest')}</h2>
              </div>
              <motion.div
                className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5"
                initial="hidden" animate="visible" variants={staggerContainer}
              >
                {leadItems.map((item) => (
                  <FeaturedCard key={item.id} item={item} onClick={() => openItem(item)} />
                ))}
              </motion.div>
            </div>

            {/* Popular This Week — only real qualifying items (>=10
                genuine views in the last 7 days, see popular() on the
                backend); the section is simply omitted when nothing
                qualifies yet, never shown empty or backfilled. */}
            {popularItems.length > 0 && (
              <div className="mb-10">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-lg font-display font-bold text-ink">{t('content_popular_week')}</h2>
                    <p className="text-xs text-ink/45">{t('content_popular_week_subtitle')}</p>
                  </div>
                </div>
                <motion.div
                  className="flex items-start gap-4 overflow-x-auto pb-2 scrollbar-none"
                  initial="hidden" animate="visible" variants={staggerContainer}
                >
                  {popularItems.map((item, i) => (
                    <PopularItem key={item.id} item={item} rank={i + 1} onClick={() => openItem(item)} />
                  ))}
                </motion.div>
              </div>
            )}

            {restItems.length > 0 && (
              <div className="mb-10">
                <motion.div
                  className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5"
                  initial="hidden" animate="visible" variants={staggerContainer}
                >
                  {restItems.map((item) => (
                    <FeaturedCard key={item.id} item={item} onClick={() => openItem(item)} />
                  ))}
                </motion.div>
              </div>
            )}

            {hasMore && (
              <div className="flex justify-center mt-2 mb-10">
                <button
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="px-6 py-3 rounded-full glass-card font-semibold text-sm disabled:opacity-60 flex items-center gap-2"
                >
                  {loadingMore && <Loader2 className="w-4 h-4 animate-spin" />}
                  {loadingMore ? t('generic_loading') : t('generic_load_more')}
                </button>
              </div>
            )}
          </>
        )}

        {/* Bottom CTA banner - direct Bible verse quotation (2 Timothy
            2:15), never auto-translated; see Home.jsx's note on this
            same pattern. */}
        <motion.div
          initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
          className="flex flex-col sm:flex-row items-center gap-4 justify-between bg-brand-gradient-soft rounded-2xl p-6"
        >
          <div className="flex items-start gap-3">
            <ScrollText className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
            <p className="text-sm text-ink/70 italic max-w-lg">
              {t('verse_2_timothy_2_15')}
              <span className="block not-italic font-semibold text-ink/60 mt-1">2 Timothy 2:15</span>
            </p>
          </div>
          <div className="text-center sm:text-right shrink-0">
            <p className="text-xs text-ink/50 mb-2">{t('content_cta_text')}</p>
            <Link
              to="/devotions"
              className="inline-block px-6 py-2.5 rounded-full bg-brand-gradient text-white text-sm font-semibold shadow-glass hover:opacity-90 transition"
            >
              {t('content_cta_button')}
            </Link>
          </div>
        </motion.div>
      </div>

      <ContentViewerModal item={activeItem} onClose={closeItem} />
    </div>
  );
}