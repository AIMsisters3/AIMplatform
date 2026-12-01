import React from 'react';
import { motion } from 'framer-motion';
import { Quote, Crown, BookOpen, HandHeart, Heart, ShieldCheck, HeartHandshake, Sunrise, Target, Eye } from 'lucide-react';
import logo from '../assets/logo-trimmed.png';
import { useLanguage } from '../context/LanguageContext.jsx';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.08 } } };

const CORE_VALUES = [
  { icon: Crown, titleKey: 'about_value_christ_first_title', textKey: 'about_value_christ_first_text' },
  { icon: BookOpen, titleKey: 'about_value_bible_title', textKey: 'about_value_bible_text' },
  { icon: HandHeart, titleKey: 'about_value_prayer_title', textKey: 'about_value_prayer_text' },
  { icon: Heart, titleKey: 'about_value_love_title', textKey: 'about_value_love_text' },
  { icon: ShieldCheck, titleKey: 'about_value_integrity_title', textKey: 'about_value_integrity_text' },
  { icon: HeartHandshake, titleKey: 'about_value_service_title', textKey: 'about_value_service_text' },
  { icon: Sunrise, titleKey: 'about_value_hope_title', textKey: 'about_value_hope_text' },
];

export default function About() {
  const { t } = useLanguage();
  return (
    <div className="min-h-screen bg-surface bg-dot-grid about-page">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-ink via-primary to-secondary py-16 sm:py-20">
        <div className="absolute inset-0 pattern-stars pointer-events-none" />
        <motion.div
          className="absolute -top-20 -right-16 w-80 h-80 rounded-full bg-accent/20 blur-3xl pointer-events-none"
          animate={{ y: [0, 24, 0] }} transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute bottom-0 left-0 w-64 h-64 rounded-full bg-white/10 blur-3xl pointer-events-none"
          animate={{ y: [0, -20, 0] }} transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute top-1/3 left-1/3 w-48 h-48 rounded-full bg-primary/20 blur-3xl pointer-events-none"
          animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div className="relative z-10 max-w-5xl mx-auto px-6 grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-10 items-center">
          <div>
            <motion.div initial="hidden" animate="visible" variants={fadeUp} className="flex items-center gap-2 mb-3">
              <span className="text-xs font-bold text-accent tracking-widest uppercase">{t('about_badge')}</span>
            </motion.div>
            <motion.h1
              initial="hidden" animate="visible" variants={fadeUp} transition={{ delay: 0.05 }}
              className="text-3xl sm:text-5xl font-display font-extrabold text-white leading-tight mb-3 max-w-2xl break-words"
            >
              {t('about_welcome_prefix')} <span className="bg-gradient-to-r from-accent via-pink-300 to-white bg-clip-text text-transparent">AIMsisters</span> {t('about_welcome_suffix')}
            </motion.h1>
            <motion.p
              initial="hidden" animate="visible" variants={fadeUp} transition={{ delay: 0.1 }}
              className="font-about-display italic text-white/85 text-lg sm:text-xl mb-6"
            >
              {t('about_tagline')}
            </motion.p>
            {/* Direct Bible verse quotation (Colossians 3:2) - never
                auto-translated; see the note on Home.jsx's Mark 16:15
                blockquote for why. */}
            <motion.div initial="hidden" animate="visible" variants={fadeUp} transition={{ delay: 0.15 }} className="flex items-start gap-2 max-w-md">
              <Quote className="w-5 h-5 text-accent shrink-0 mt-0.5" />
              <p className="text-white/70 italic text-sm sm:text-base">
                {t('verse_colossians_3_2')}
                <span className="block not-italic text-accent font-semibold text-xs tracking-wide uppercase mt-1">Colossians 3:2</span>
              </p>
            </motion.div>
          </div>

          {/* The ministry's own logo, given real presence in the hero
              instead of being confined to the navbar - no stock/invented
              "three sisters" photo stands in for the actual founders. */}
          <motion.div
            initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: 'easeOut', delay: 0.1 }}
            className="relative mx-auto md:mx-0"
          >
            <motion.div
              className="absolute inset-0 rounded-full bg-accent/30 blur-2xl"
              animate={{ scale: [1, 1.12, 1] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            />
            <div className="relative w-56 h-56 sm:w-72 sm:h-72 rounded-full bg-white/95 shadow-glass flex items-center justify-center p-6 ring-4 ring-white/20">
              <img src={logo} alt="AIMsisters logo" className="w-full h-full object-contain" />
            </div>
          </motion.div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-6 py-14">
        {/* Our Story + Mission/Vision */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-16">
          <motion.div initial="hidden" animate="visible" variants={fadeUp}>
            <h2 className="font-display font-bold text-2xl mb-4">{t('about_our_story')}</h2>
            <div className="space-y-4 text-ink/70 leading-relaxed">
              <p>
                {t('about_story_p1_prefix')} <strong className="text-ink">Alina, Irya, {t('about_and')} Maria</strong>. {t('about_story_p1_suffix')}
              </p>
              <p>
                {t('about_story_p2')}
              </p>
              <p>
                {t('about_story_p3')}
              </p>
            </div>
          </motion.div>

          <motion.div initial="hidden" animate="visible" variants={stagger} className="space-y-5">
            <motion.div variants={fadeUp} className="glass-card p-6">
              <div className="w-11 h-11 rounded-xl2 bg-brand-gradient-soft flex items-center justify-center mb-3">
                <Target className="w-5 h-5 text-secondary" />
              </div>
              <h3 className="font-display font-bold text-lg mb-2">{t('about_our_mission')}</h3>
              <p className="text-ink/70 text-sm leading-relaxed">{t('home_mission_text')}</p>
            </motion.div>
            <motion.div variants={fadeUp} className="glass-card p-6">
              <div className="w-11 h-11 rounded-xl2 bg-brand-gradient-soft flex items-center justify-center mb-3">
                <Eye className="w-5 h-5 text-secondary" />
              </div>
              <h3 className="font-display font-bold text-lg mb-2">{t('about_our_vision')}</h3>
              <p className="text-ink/70 text-sm leading-relaxed">{t('about_vision_text')}</p>
            </motion.div>
          </motion.div>
        </div>

        {/* Our Core Values */}
        <div className="mb-16">
          <motion.h2
            initial="hidden" animate="visible" variants={fadeUp}
            className="font-display font-bold text-2xl text-center mb-8"
          >
            {t('about_core_values')}
          </motion.h2>
          <motion.div
            initial="hidden" animate="visible" variants={stagger}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-4"
          >
            {CORE_VALUES.map((v) => (
              <motion.div key={v.titleKey} variants={fadeUp} className="text-center">
                <div className="w-14 h-14 rounded-full bg-brand-gradient-soft flex items-center justify-center mx-auto mb-3">
                  <v.icon className="w-6 h-6 text-secondary" />
                </div>
                <h3 className="font-display font-bold text-sm mb-1">{t(v.titleKey)}</h3>
                <p className="text-xs text-ink/55 leading-snug">{t(v.textKey)}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* Everything we do is for one purpose */}
        <motion.div
          initial="hidden" animate="visible" variants={fadeUp}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-[#3a2a6e] to-secondary p-8 sm:p-12 text-center"
        >
          <div className="absolute inset-0 pattern-stars pointer-events-none" />
          <div className="absolute -top-10 -left-10 w-56 h-56 rounded-full bg-accent/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-10 -right-10 w-64 h-64 rounded-full bg-white/10 blur-3xl pointer-events-none" />
          <h2 className="relative z-10 font-display italic text-xl sm:text-2xl text-white/90 mb-3">
            {t('about_purpose_heading')}
          </h2>
          <p className="relative z-10 text-white/80 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
            {t('about_purpose_text')}
          </p>
        </motion.div>
      </div>
    </div>
  );
}
