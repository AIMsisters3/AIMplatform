import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { NotebookText, BookOpen } from 'lucide-react';
import api from '../api/axios.js';
import { useLanguage } from '../context/LanguageContext.jsx';

function fmtDate(s) {
  if (!s) return '';
  return new Date(s).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}

export default function MyNotes() {
  const { t } = useLanguage();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/notes')
      .then((r) => setNotes(r.data?.data?.items || []))
      .catch(() => setNotes([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-6 py-14">
      <h1 className="text-3xl font-bold mb-2">{t('notes_title')}</h1>
      <p className="text-ink/60 mb-8">{t('notes_subtitle')}</p>

      {loading ? (
        <p className="text-ink/50">{t('notes_loading')}</p>
      ) : notes.length === 0 ? (
        <div className="glass-card p-10 text-center">
          <NotebookText className="w-10 h-10 mx-auto text-ink/20 mb-3" />
          <p className="text-ink/50 mb-4">{t('notes_empty')}</p>
          <Link to="/bible-studies" className="text-secondary font-semibold text-sm">{t('notes_browse_studies')} →</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {notes.map((n) => (
            <Link key={n.id} to={`/notes/${n.id}`} className="glass-card p-5 hover:-translate-y-1 transition-transform">
              <h3 className="font-display font-semibold text-ink mb-1.5 line-clamp-1">{n.title || t('notes_untitled')}</h3>
              <p className="text-sm text-ink/60 line-clamp-3 mb-3">{n.body}</p>
              <div className="flex items-center justify-between text-xs text-ink/40">
                {n.study_title ? (
                  <span className="flex items-center gap-1 truncate">
                    <BookOpen className="w-3.5 h-3.5 text-secondary shrink-0" /> <span className="truncate">{n.study_title}</span>
                  </span>
                ) : <span />}
                <span className="shrink-0">{fmtDate(n.updated_at || n.created_at)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
