import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight, BookOpen, ScrollText, Layers, Loader2, Inbox, Quote, Users, Sparkles,
  Headphones, FileText, Calendar,
} from 'lucide-react';
import api from '../api/axios.js';
import ContentCard from '../Components/ContentCard.jsx';
import LiveNowStrip from '../Components/LiveNowStrip.jsx';
import ExpandingSearchButton from '../Components/ExpandingSearchButton.jsx';
import FloatingWhatsAppButton from '../Components/FloatingWhatsAppButton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { usePaginatedList } from '../hooks/usePaginatedList.js';
import { getVerseOfDay } from '../utils/verseOfDay.js';
import { getItemKind } from '../utils/mediaKind.js';
import bibleStudyHero from '../assets/bible-study-hero.png';
import danielCover from '../assets/prophecy/daniel.webp';
import revelationCover from '../assets/prophecy/revelation.webp';
import matthew24Cover from '../assets/prophecy/matthew-24.webp';

// Per explicit request: these three always show this exact artwork,
// regardless of whatever (if anything) is set in series.cover_image for
// them - not admin-uploadable, bundled straight into the build. Keyed by
// slug so any FUTURE admin-created Prophecy collection (the redesign
// spec does allow adding more) still falls through to the normal
// cover_image-or-placeholder treatment below.
const PROPHECY_HARDCODED_COVERS = {
  daniel: danielCover,
  revelation: revelationCover,
  'matthew-24': matthew24Cover,
};

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};
const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

/**
 * The Prophecy row's three permanent books - a deliberately more ornate,
 * "anchor" treatment than a plain SeriesCard (full-bleed cover art, a
 * gold accent line, a wax-seal-style badge, concentric ring ornament,
 * bigger type) since these never change and are meant to feel like the
 * page's centerpiece, not blend into an admin-growable list.
 */
function ProphecyCard({ s }) {
  const { t } = useLanguage();
  const hardcoded = PROPHECY_HARDCODED_COVERS[s.slug];

  // Already-finished artwork (title/subtitle/reference baked in) - shown
  // as-is with just a small "Explore" affordance, not the generic
  // overlay treatment below (which would otherwise duplicate the title).
  if (hardcoded) {
    return (
      <Link
        to={`/series/${s.slug}`}
        className="group relative block rounded-3xl overflow-hidden shadow-glass aspect-video bg-ink ring-1 ring-accent/25 hover:ring-accent/50 transition-all"
      >
        <img
          src={hardcoded}
          alt={s.title}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/35 via-transparent to-transparent" />
        <div className="absolute bottom-5 left-6">
          <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-ink text-xs font-bold shadow-glass group-hover:bg-accent group-hover:text-white transition-colors">
            {t('bible_studies_explore')} <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </Link>
    );
  }

  return (
    <CollectionCard
      to={`/series/${s.slug}`}
      coverImage={s.cover_image}
      title={s.title}
      meta={`${s.episode_count} ${t(Number(s.episode_count) === 1 ? 'bible_studies_study_one' : 'bible_studies_study_many')}`}
      badge={t('bible_studies_badge_prophecy')}
      badgeIcon={ScrollText}
      placeholderIcon={ScrollText}
      accent
    />
  );
}

/**
 * The one full-image card shape every Bible Studies collection/plan uses
 * (Prophecy's own non-hardcoded fallback, Explore Bible Topics, Bible
 * Reading Plan) - every card is the same fixed aspect-video box (like a
 * uniform YouTube tile grid) so cards line up evenly; object-cover fills
 * that box completely with the uploaded cover, no empty bars.
 */
function CollectionCard({ to, coverImage, title, meta, badge, badgeIcon: BadgeIcon, placeholderIcon: PlaceholderIcon, accent = false }) {
  return (
    <Link
      to={to}
      className={`group relative block rounded-3xl overflow-hidden shadow-glass aspect-video bg-ink ${accent ? 'ring-1 ring-accent/25 hover:ring-accent/50' : ''} transition-all`}
    >
      {coverImage ? (
        <img
          src={coverImage}
          alt={title}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-ink via-[#3D2E6B] to-primary flex items-center justify-center">
          {PlaceholderIcon && <PlaceholderIcon className="w-16 h-16 text-white/10" />}
        </div>
      )}
      {accent && <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-accent via-secondary to-accent" />}
      <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/20 to-transparent" />
      <div className="absolute inset-0 p-5 flex flex-col justify-end">
        {badge && (
          <span className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-accent text-white text-[10px] font-bold uppercase tracking-wide mb-2 shadow-glass ring-2 ring-white/25">
            {BadgeIcon && <BadgeIcon className="w-3 h-3" />} {badge}
          </span>
        )}
        <h3 className="text-lg font-display font-extrabold text-white leading-tight mb-1 [text-shadow:0_2px_16px_rgba(0,0,0,0.45)] line-clamp-2">{title}</h3>
        {meta && <p className="text-white/70 text-xs">{meta}</p>}
      </div>
    </Link>
  );
}

/** A lighter card for the general (admin-created, non-Prophecy) series row. */
function SeriesCard({ s }) {
  const { t } = useLanguage();
  return (
    <Link to={`/series/${s.slug}`} className="group glass-card overflow-hidden hover:-translate-y-1 transition-transform block">
      <div className="h-36 bg-brand-gradient-soft overflow-hidden relative">
        {s.cover_image ? (
          <img
            src={s.cover_image}
            alt={s.title}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Layers className="w-8 h-8 text-secondary" />
          </div>
        )}
      </div>
      <div className="p-4">
        <h3 className="font-display font-semibold text-sm leading-snug line-clamp-1 mb-1">{s.title}</h3>
        <p className="text-xs text-ink/50">{s.episode_count} {t(Number(s.episode_count) === 1 ? 'bible_studies_study_one' : 'bible_studies_study_many')}</p>
      </div>
    </Link>
  );
}

/**
 * Full-width band wrapping one curated row (Featured / Prophecy / Bible
 * Reading Plan / Explore More / Latest): an icon + title + one-line
 * subtitle, then a grid of cards. Every band shares the same background
 * (per explicit request - no alternating tints between sections).
 */
function SectionBand({ icon: Icon, title, subtitle, action, children }) {
  return (
    <section className="bg-white py-12 sm:py-14">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-brand-gradient flex items-center justify-center shrink-0 shadow-glass">
              <Icon className="w-5 h-5 text-white" />
            </span>
            <div>
              <h2 className="font-display font-extrabold text-xl text-ink tracking-tight">{title}</h2>
              {subtitle && <p className="text-sm text-ink/50 mt-0.5 max-w-lg">{subtitle}</p>}
            </div>
          </div>
          {action}
        </div>
        {children}
      </div>
    </section>
  );
}

// Compact icon + title + one tag-line card - the reference screenshot's
// tile shape, used for every row except Prophecy (which keeps its richer
// full-bleed photo treatment, since admin-added cover art is meaningful
// there - see ProphecyCard above).
function StudyTile({ to, icon: Icon, title, meta }) {
  return (
    <Link
      to={to}
      className="group flex items-center gap-3 bg-white rounded-2xl border border-ink/5 px-4 py-3.5 hover:border-secondary/30 hover:shadow-glass hover:-translate-y-0.5 transition-all"
    >
      <span className="w-10 h-10 rounded-xl bg-brand-gradient-soft flex items-center justify-center shrink-0 group-hover:bg-brand-gradient transition-colors">
        <Icon className="w-4.5 h-4.5 text-secondary group-hover:text-white transition-colors" />
      </span>
      <div className="min-w-0">
        <h3 className="font-display font-semibold text-sm text-ink leading-snug line-clamp-1">{title}</h3>
        {meta && <p className="text-[11px] font-bold text-secondary/70 uppercase tracking-wide truncate mt-0.5">{meta}</p>}
      </div>
    </Link>
  );
}

const FORMAT_TILE = {
  audio: { icon: Headphones, labelKey: 'bible_studies_format_audio' },
  pdf: { icon: FileText, labelKey: 'bible_studies_format_pdf' },
};

export default function BibleStudies() {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [featured, setFeatured] = useState([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [allSeries, setAllSeries] = useState([]);
  const [readingPlans, setReadingPlans] = useState([]);
  const [readingPlansLoading, setReadingPlansLoading] = useState(true);
  const [search, setSearch] = useState('');
  const verse = useMemo(() => getVerseOfDay(), []);

  const searchParams = useMemo(() => ({
    language,
    search: search || undefined,
  }), [language, search]);
  // Only actually fetched/shown while a search is active - the default
  // view is the curated Featured/Prophecy/Explore rows below, not a flat
  // "every Bible study" list.
  const { items: searchResults, loading: searchLoading, loadingMore, hasMore, loadMore } = usePaginatedList('/bible-studies', searchParams, 24);

  useEffect(() => {
    api.get('/bible-studies/featured', { params: { limit: 8 } })
      .then((r) => setFeatured(r.data?.data?.items || []))
      .catch(() => setFeatured([]))
      .finally(() => setFeaturedLoading(false));
    // Fetched once, split client-side into Prophecy vs everything else.
    // sort=order_index uses the admin-set display order (Bible Studies
    // admin -> Prophecy/Explore Bible Topics) instead of the generic
    // /series page's own "most recently active first" default - an
    // admin can now create additional Prophecy collections too, so this
    // can no longer assume exactly 3.
    api.get('/series', { params: { section: 'bible_study', limit: 50, sort: 'order_index' } })
      .then((r) => setAllSeries(r.data?.data?.items || []))
      .catch(() => setAllSeries([]));
    // The real Bible Reading Plan feature (migration 043) - a standalone
    // daily-reading schedule, not a series/episode at all.
    api.get('/reading-plans')
      .then((r) => setReadingPlans(r.data?.data?.items || []))
      .catch(() => setReadingPlans([]))
      .finally(() => setReadingPlansLoading(false));
  }, []);

  const prophecySeries = useMemo(
    () => allSeries.filter((s) => s.is_prophecy),
    [allSeries]
  );
  const exploreSeries = useMemo(
    () => allSeries.filter((s) => !s.is_prophecy),
    [allSeries]
  );
  const isSearching = search.trim().length > 0;

  return (
    <>
    <div className="min-h-screen bg-surface bg-dot-grid">
      {/* Hero — a deeper, contemplative indigo rather than the site's
          default purple-led hero (fitting a study/reflection page), with
          a large faint open-book watermark, soft drifting glows, the
          Verse of the Day folded directly in as its own glass panel, and
          the corner expand-search (spec: icon only, expands on click). */}
      <section className="relative overflow-hidden min-h-[460px] sm:min-h-[560px] flex items-center py-14">
        {/* Real photo background (per explicit request - the illustrated
            gradient hero read as too plain/empty on its own) with a
            left-to-right scrim so white text stays legible over a bright,
            warm-toned photo rather than a dark one. */}
        <div className="absolute inset-0">
          <img
            src={bibleStudyHero}
            alt=""
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-ink/95 via-ink/75 to-ink/20" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-ink/10" />
        </div>

        <div className="relative z-10 max-w-5xl mx-auto px-6 w-full">
          <motion.div initial="hidden" animate="visible" variants={fadeUp} className="flex items-center gap-2 mb-4">
            <span className="w-9 h-9 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
              <BookOpen className="w-4.5 h-4.5 text-accent" />
            </span>
            <span className="text-sm font-semibold text-accent tracking-wide uppercase">{t('bible_studies_eyebrow')}</span>
          </motion.div>
          <motion.h1
            initial="hidden" animate="visible" variants={fadeUp} transition={{ delay: 0.05 }}
            className="text-3xl sm:text-4xl md:text-5xl font-display font-extrabold text-white leading-tight mb-3 max-w-2xl break-words [text-shadow:0_2px_20px_rgba(0,0,0,0.35)]"
          >
            {t('bible_studies_hero_title')}
          </motion.h1>
          <motion.p
            initial="hidden" animate="visible" variants={fadeUp} transition={{ delay: 0.1 }}
            className="font-body text-white/85 text-base sm:text-lg mb-8 max-w-xl"
          >
            {t('bible_studies_hero_subtitle')}
          </motion.p>

          <motion.div
            initial="hidden" animate="visible" variants={fadeUp} transition={{ delay: 0.15 }}
            className="rounded-2xl bg-white/10 backdrop-blur-xl border border-white/10 px-6 py-5 max-w-xl"
          >
            <div className="flex items-start gap-3">
              <Quote className="w-5 h-5 text-accent shrink-0 mt-0.5" />
              <div>
                <p className="italic text-white/90 text-sm sm:text-base leading-relaxed">"{verse.text}"</p>
                <p className="text-accent font-semibold text-xs tracking-wide uppercase mt-2">{verse.reference}</p>
              </div>
            </div>
          </motion.div>
        </div>

        <div className="absolute z-20 bottom-5 right-5 sm:bottom-8 sm:right-8">
          <ExpandingSearchButton value={search} onChange={setSearch} placeholder={t('bible_studies_search_placeholder')} />
        </div>
      </section>

      {/* No padding when there's nothing to show here (LiveNowStrip
          renders null with no live items) - otherwise an empty py-12 box
          leaves a blank gap between the hero and the first curated band
          below. */}
      <div className={`max-w-7xl mx-auto px-6 ${isSearching ? 'py-12' : 'pt-6'}`}>
        <LiveNowStrip endpoint="/bible-studies" itemHref={(item) => `/bible-studies/${item.slug}`} />

        {isSearching && (
          /* Search mode - a flat filtered grid, same ContentCard the
             curated bands below use, replacing them while a search is
             active rather than sitting alongside them. */
          searchLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-56 rounded-2xl bg-white/70 shadow-glass animate-pulse" />
              ))}
            </div>
          ) : searchResults.length === 0 ? (
            <div className="glass-card p-10 text-center mb-12">
              <Inbox className="w-8 h-8 text-ink/25 mx-auto mb-3" />
              <p className="text-ink/50">{t('bible_studies_no_match').replace('{q}', search)}</p>
            </div>
          ) : (
            <div className="mb-12">
              <h2 className="font-display font-bold text-xl mb-4">{t('bible_studies_search_results')}</h2>
              <motion.div
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
                initial="hidden" animate="visible" variants={staggerContainer}
              >
                {searchResults.map((item) => (
                  <motion.div key={item.id} variants={fadeUp}>
                    <Link to={`/bible-studies/${item.slug}`}><ContentCard item={item} /></Link>
                  </motion.div>
                ))}
              </motion.div>
              {hasMore && (
                <div className="flex justify-center mt-8">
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
            </div>
          )
        )}
      </div>

      {/* Exactly 4 curated bands, in this order, and nothing else:
          Featured Studies -> Prophecies -> Bible Reading Plan ->
          Explore Bible Topics (redesign spec). */}
      {!isSearching && (
        <>
          {/* Featured Studies - purely the most liked/viewed (see
              BibleStudy::featuredRanked()), deliberately not the same
              ranking the Home page's own Featured section shows. */}
          {(featuredLoading || featured.length > 0) && (
            <SectionBand
              icon={Sparkles}
              title={t('bible_studies_featured_title')}
              subtitle={t('bible_studies_featured_subtitle')}
            >
              {featuredLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="h-[70px] rounded-2xl bg-surface animate-pulse" />
                  ))}
                </div>
              ) : (
                <motion.div
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
                  initial="hidden" animate="visible" variants={staggerContainer}
                >
                  {featured.map((item) => {
                    const kind = getItemKind(item);
                    const { icon, labelKey } = FORMAT_TILE[kind] || FORMAT_TILE.audio;
                    return (
                      <motion.div key={item.id} variants={fadeUp}>
                        <StudyTile
                          to={`/bible-studies/${item.slug}`}
                          icon={icon}
                          title={item.title}
                          meta={`${t(labelKey)} · ${item.views ?? 0} ${t('bible_studies_views_suffix')}`}
                        />
                      </motion.div>
                    );
                  })}
                </motion.div>
              )}
            </SectionBand>
          )}

          {/* Prophecies - exactly Daniel/Revelation/Matthew 24, permanent. */}
          {prophecySeries.length > 0 && (
            <SectionBand
              icon={ScrollText}
              title={t('bible_studies_prophecies_title')}
              subtitle={t('bible_studies_prophecies_subtitle')}
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                {prophecySeries.map((s) => <ProphecyCard key={s.id} s={s} />)}
              </div>
            </SectionBand>
          )}

          {/* Bible Reading Plan - a real, standalone daily-reading
              schedule feature (migration 043 / ReadingPlanController),
              not tied to any audio/PDF upload. */}
          {(readingPlansLoading || readingPlans.length > 0) && (
            <SectionBand
              icon={Calendar}
              title={t('bible_studies_reading_plan_title')}
              subtitle={t('bible_studies_reading_plan_subtitle')}
            >
              {readingPlansLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="aspect-video rounded-3xl bg-surface animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {readingPlans.map((p) => (
                    <CollectionCard
                      key={p.id}
                      to={`/reading-plans/${p.slug}`}
                      coverImage={p.cover_image}
                      title={p.title}
                      meta={`${p.day_count} ${t(Number(p.day_count) === 1 ? 'bible_studies_day_one' : 'bible_studies_day_many')}`}
                      badge={t('bible_studies_badge_reading_plan')}
                      badgeIcon={Calendar}
                      placeholderIcon={Calendar}
                    />
                  ))}
                </div>
              )}
            </SectionBand>
          )}

          {/* Explore Bible Topics - every other admin-created study
              series/collection (e.g. "The Great Controversy", "Steps to
              Christ"), fully dynamic - no hardcoded examples. */}
          {exploreSeries.length > 0 && (
            <SectionBand
              icon={Layers}
              title={t('bible_studies_explore_topics_title')}
              subtitle={t('bible_studies_explore_topics_subtitle')}
              action={
                <Link to="/series?section=bible_study" className="flex items-center gap-1 text-xs font-semibold text-secondary shrink-0">
                  {t('generic_view_all')} <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              }
            >
              <motion.div
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
                initial="hidden" animate="visible" variants={staggerContainer}
              >
                {exploreSeries.map((s) => (
                  <motion.div key={s.id} variants={fadeUp}>
                    <CollectionCard
                      to={`/series/${s.slug}`}
                      coverImage={s.cover_image}
                      title={s.title}
                      meta={`${s.episode_count} ${t(Number(s.episode_count) === 1 ? 'bible_studies_chapter_one' : 'bible_studies_chapter_many')}`}
                      badge={t('bible_studies_badge_topic')}
                      badgeIcon={Layers}
                      placeholderIcon={Layers}
                    />
                  </motion.div>
                ))}
              </motion.div>
            </SectionBand>
          )}

          {!featuredLoading && !readingPlansLoading && featured.length === 0
            && prophecySeries.length === 0 && readingPlans.length === 0 && exploreSeries.length === 0 && (
            <div className="max-w-7xl mx-auto px-6 py-12">
              <div className="glass-card p-10 text-center">
                <Inbox className="w-8 h-8 text-ink/25 mx-auto mb-3" />
                <p className="text-ink/50">{t('bible_studies_empty')}</p>
              </div>
            </div>
          )}
        </>
      )}

      {/* Join AIMsisters Community — only for visitors who aren't
          already part of it; no dedicated community page exists yet,
          so this leads to registration/login, the real destination
          for "joining" today (comments, testimonies, notes, bookmarks
          all require an account). */}
      {!user && (
        <div className="max-w-7xl mx-auto px-6 pb-12">
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
            className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-[#3a2a6e] to-secondary p-8 sm:p-10 text-center"
          >
            <div className="absolute -top-10 -left-10 w-56 h-56 rounded-full bg-accent/20 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-10 -right-10 w-64 h-64 rounded-full bg-white/10 blur-3xl pointer-events-none" />
            <Users className="relative z-10 w-8 h-8 text-accent mx-auto mb-4" />
            <h2 className="relative z-10 text-2xl sm:text-3xl font-display font-bold text-white mb-2">
              {t('bible_studies_join_title')}
            </h2>
            <p className="relative z-10 text-white/70 max-w-md mx-auto mb-6">
              {t('bible_studies_join_text')}
            </p>
            <Link
              to="/login"
              className="relative z-10 inline-block px-8 py-3 rounded-full bg-brand-gradient text-white font-semibold shadow-glass hover:opacity-90 transition"
            >
              {t('bible_studies_join_cta')}
            </Link>
          </motion.div>
        </div>
      )}
    </div>
    {/* Fixed to the viewport, follows scroll - same component
        BibleStudyDetail.jsx uses, reading its number from Site
        Settings rather than a hardcoded link. */}
    <FloatingWhatsAppButton />
    </>
  );
}
