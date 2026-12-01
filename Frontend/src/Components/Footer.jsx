import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="bg-ink text-white/80 mt-16">
      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <h3 className="text-white font-display font-bold text-lg mb-3">AIMsisters</h3>
          <p className="text-sm leading-relaxed text-white/60">
            {t('footer_mission')}
          </p>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-3">{t('footer_explore')}</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/bible-studies" className="hover:text-white">{t('nav_bible_studies')}</Link></li>
            <li><Link to="/series" className="hover:text-white">{t('nav_series')}</Link></li>
            <li><Link to="/devotions" className="hover:text-white">{t('nav_devotions')}</Link></li>
            <li><Link to="/news" className="hover:text-white">{t('nav_news')}</Link></li>
            <li><Link to="/gallery" className="hover:text-white">{t('nav_gallery')}</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-3">{t('nav_shop')}</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/shop" className="hover:text-white">{t('footer_bookstore')}</Link></li>
            <li><Link to="/shop" className="hover:text-white">{t('footer_bibles_guides')}</Link></li>
            <li><Link to="/shop" className="hover:text-white">{t('footer_christian_music')}</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-3">{t('footer_ministry')}</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/about" className="hover:text-white">{t('footer_about_us')}</Link></li>
            <li><Link to="/contact" className="hover:text-white">{t('nav_contact')}</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">
        © {new Date().getFullYear()} AIMsisters. {t('footer_rights')}
      </div>
    </footer>
  );
}
