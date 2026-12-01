import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Quote, Mail, Phone, MapPin, Send, HandHeart, BookOpen, Sunrise, Video, BookMarked, Bell, Loader2 } from 'lucide-react';
import api from '../api/axios.js';
import useWhatsAppNumber from '../hooks/useWhatsAppNumber.js';
import { useLanguage } from '../context/LanguageContext.jsx';

// Real ministry contact details — the same email already used as the
// Contact form's own inbox on the backend (ContactController::CONTACT_INBOX).
const CONTACT_EMAIL = 'aimsisters3@gmail.com';
const CONTACT_LOCATION = 'Online';

// Mirrors ContactController::SUBJECTS exactly (Backend/controllers/ContactController.php).
const SUBJECTS = ['General Inquiry', 'Prayer Request', 'Testimony', 'Partnership / Support', 'Technical Issue', 'Other'];
const SUBJECT_KEY = {
  'General Inquiry': 'contact_subject_general',
  'Prayer Request': 'contact_subject_prayer',
  'Testimony': 'contact_subject_testimony',
  'Partnership / Support': 'contact_subject_partnership',
  'Technical Issue': 'contact_subject_technical',
  'Other': 'contact_subject_other',
};

const FOLLOW_TOPICS = [
  { icon: BookOpen, labelKey: 'contact_follow_verses' },
  { icon: Sunrise, labelKey: 'contact_follow_devotionals' },
  { icon: Video, labelKey: 'contact_follow_videos' },
  { icon: BookMarked, labelKey: 'contact_follow_studies' },
  { icon: Bell, labelKey: 'contact_follow_updates' },
  { icon: HandHeart, labelKey: 'contact_follow_prayer' },
];

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.08 } } };

export default function Contact() {
  const { t } = useLanguage();
  const { link: whatsappLink, display: whatsappDisplay } = useWhatsAppNumber();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      await api.post('/contact', form);
      setSent(true);
    } catch (err) {
      setError(err.response?.data?.message || t('contact_send_error'));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface bg-dot-grid">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-ink via-primary to-secondary py-16 sm:py-20">
        <motion.div
          className="absolute -top-20 -left-16 w-80 h-80 rounded-full bg-accent/20 blur-3xl pointer-events-none"
          animate={{ y: [0, 24, 0] }} transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div className="relative z-10 max-w-5xl mx-auto px-6">
          <motion.div initial="hidden" animate="visible" variants={fadeUp} className="flex items-center gap-2 mb-3">
            <span className="text-xs font-bold text-accent tracking-widest uppercase">{t('contact_badge')}</span>
          </motion.div>
          <motion.h1
            initial="hidden" animate="visible" variants={fadeUp} transition={{ delay: 0.05 }}
            className="font-display italic text-3xl sm:text-5xl font-extrabold text-white leading-tight mb-4 max-w-xl break-words"
          >
            {t('contact_hero_title')}
          </motion.h1>
          <motion.p
            initial="hidden" animate="visible" variants={fadeUp} transition={{ delay: 0.1 }}
            className="text-white/80 text-base sm:text-lg max-w-xl mb-6"
          >
            {t('contact_hero_text')}
          </motion.p>
          {/* Direct Bible verse quotation (Galatians 6:2) - never auto-translated; see Home.jsx's note on this pattern. */}
          <motion.div initial="hidden" animate="visible" variants={fadeUp} transition={{ delay: 0.15 }} className="flex items-start gap-2 max-w-md">
            <Quote className="w-5 h-5 text-accent shrink-0 mt-0.5" />
            <p className="text-white/70 italic text-sm sm:text-base">
              {t('verse_galatians_6_2')}
              <span className="block not-italic text-accent font-semibold text-xs tracking-wide uppercase mt-1">Galatians 6:2</span>
            </p>
          </motion.div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-6 py-14">
        {/* Get in Touch */}
        <motion.div
          initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
          className="text-center mb-8"
        >
          <h2 className="font-display font-bold text-2xl">{t('contact_get_in_touch')}</h2>
        </motion.div>
        <motion.div
          initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} variants={stagger}
          className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-14"
        >
          <motion.a href={`mailto:${CONTACT_EMAIL}`} variants={fadeUp} className="glass-card p-6 text-center hover:-translate-y-1 transition-transform">
            <div className="w-12 h-12 rounded-full bg-brand-gradient flex items-center justify-center mx-auto mb-3 shadow-glass">
              <Mail className="w-5 h-5 text-white" />
            </div>
            <p className="font-semibold text-sm mb-0.5">{t('contact_email_label')}</p>
            <p className="text-ink/60 text-xs break-all">{CONTACT_EMAIL}</p>
          </motion.a>
          {whatsappLink && (
            <motion.a href={whatsappLink} target="_blank" rel="noopener noreferrer" variants={fadeUp} className="glass-card p-6 text-center hover:-translate-y-1 transition-transform">
              <div className="w-12 h-12 rounded-full bg-brand-gradient flex items-center justify-center mx-auto mb-3 shadow-glass">
                <Phone className="w-5 h-5 text-white" />
              </div>
              <p className="font-semibold text-sm mb-0.5">{t('contact_whatsapp_label')}</p>
              <p className="text-ink/60 text-xs">{whatsappDisplay}</p>
            </motion.a>
          )}
          <motion.div variants={fadeUp} className="glass-card p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-brand-gradient flex items-center justify-center mx-auto mb-3 shadow-glass">
              <MapPin className="w-5 h-5 text-white" />
            </div>
            <p className="font-semibold text-sm mb-0.5">{t('contact_location_label')}</p>
            <p className="text-ink/60 text-xs">{CONTACT_LOCATION}</p>
          </motion.div>
        </motion.div>

        {/* Prayer Requests */}
        <motion.div
          initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
          className="glass-card p-6 sm:p-8 mb-14 flex flex-col sm:flex-row items-center gap-6"
        >
          <div className="w-16 h-16 rounded-full bg-brand-gradient-soft flex items-center justify-center shrink-0">
            <HandHeart className="w-8 h-8 text-secondary" />
          </div>
          <div className="text-center sm:text-left">
            <h3 className="font-display font-bold text-lg mb-2">{t('contact_prayer_title')}</h3>
            <p className="text-ink/70 text-sm leading-relaxed mb-2">
              {t('contact_prayer_text')}
            </p>
            {/* Direct Bible verse quotation (Jeremiah 33:3) - never auto-translated; see Home.jsx's note on this pattern. */}
            <p className="text-secondary italic text-sm font-medium">
              {t('verse_jeremiah_33_3')} <span className="not-italic font-semibold">— Jeremiah 33:3</span>
            </p>
          </div>
        </motion.div>

        {/* Follow Our Ministry */}
        <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} className="mb-14">
          <h2 className="font-display font-bold text-xl mb-1">{t('contact_follow_title')}</h2>
          <p className="text-ink/50 text-sm mb-5">{t('contact_follow_subtitle')}</p>
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} variants={stagger}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4"
          >
            {FOLLOW_TOPICS.map((topic) => (
              <motion.div key={topic.labelKey} variants={fadeUp} className="text-center">
                <div className="w-12 h-12 rounded-full bg-brand-gradient-soft flex items-center justify-center mx-auto mb-2">
                  <topic.icon className="w-5 h-5 text-secondary" />
                </div>
                <p className="text-xs text-ink/60 font-medium">{t(topic.labelKey)}</p>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>

        {/* Send Us a Message */}
        <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
          <h2 className="font-display font-bold text-xl mb-5">{t('contact_send_message_title')}</h2>

          {sent ? (
            <div className="glass-card p-8 text-center">
              <p className="font-semibold text-secondary">{t('contact_sent_success')}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="glass-card p-6 sm:p-8 space-y-4">
              {error && <p className="text-sm text-red-500 font-medium">{error}</p>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs font-semibold text-ink/50">{t('contact_full_name')}</span>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder={t('contact_name_placeholder')}
                    className="mt-1 w-full px-4 py-3 rounded-xl2 border border-ink/10 focus:outline-none focus:ring-2 focus:ring-secondary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-ink/50">{t('contact_subject_label')}</span>
                  <select
                    required
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    className="mt-1 w-full px-4 py-3 rounded-xl2 border border-ink/10 focus:outline-none focus:ring-2 focus:ring-secondary bg-white"
                  >
                    <option value="">{t('contact_select_subject')}</option>
                    {SUBJECTS.map((s) => <option key={s} value={s}>{t(SUBJECT_KEY[s])}</option>)}
                  </select>
                </label>
              </div>
              <label className="block">
                <span className="text-xs font-semibold text-ink/50">{t('contact_email_address')}</span>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className="mt-1 w-full px-4 py-3 rounded-xl2 border border-ink/10 focus:outline-none focus:ring-2 focus:ring-secondary"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-ink/50">{t('contact_message_label')}</span>
                <textarea
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder={t('contact_message_placeholder')}
                  rows={5}
                  className="mt-1 w-full px-4 py-3 rounded-2xl border border-ink/10 focus:outline-none focus:ring-2 focus:ring-secondary"
                />
              </label>
              <button
                disabled={sending}
                className="px-8 py-3 rounded-full bg-brand-gradient text-white font-semibold shadow-glass hover:opacity-90 transition disabled:opacity-60 flex items-center gap-2"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {sending ? t('contact_sending') : t('contact_send_message_button')}
              </button>
            </form>
          )}
        </motion.div>

        {/* Thank you banner */}
        <motion.div
          initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-[#3a2a6e] to-secondary p-8 sm:p-10 text-center mt-14"
        >
          <div className="absolute -top-10 -right-10 w-56 h-56 rounded-full bg-accent/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-10 -left-10 w-64 h-64 rounded-full bg-white/10 blur-3xl pointer-events-none" />
          <h2 className="relative z-10 font-display font-bold text-xl sm:text-2xl text-white mb-3">
            {t('contact_thankyou_title')}
          </h2>
          <p className="relative z-10 text-white/75 max-w-xl mx-auto text-sm sm:text-base leading-relaxed mb-4">
            {t('contact_thankyou_text')}
          </p>
          {/* Direct Bible verse quotation (Jude 24) - never auto-translated; see Home.jsx's note on this pattern. */}
          <p className="relative z-10 text-accent italic text-sm font-medium max-w-xl mx-auto">
            {t('verse_jude_24')} <span className="not-italic font-semibold text-white/80">— Jude 24</span>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
