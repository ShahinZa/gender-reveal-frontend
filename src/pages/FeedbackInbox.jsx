import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import feedbackService from '../api/feedbackService';
import BrandLogo from '../components/BrandLogo';
import ThemeToggle from '../components/ThemeToggle';
import Footer from '../components/Footer';
import { Alert } from '../components/common';
import {
  InboxIcon,
  ReplayIcon,
  StarIcon,
  EnvelopeIcon,
  CheckIcon,
  ArchiveIcon,
  TrashIcon,
} from '../components/Icons';

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'new', label: 'New' },
  { id: 'reviewed', label: 'Reviewed' },
  { id: 'archived', label: 'Archived' },
];

const CATEGORY_FILTERS = [
  { id: 'all', label: 'All topics' },
  { id: 'idea', label: 'Idea' },
  { id: 'experience', label: 'Experience' },
  { id: 'bug', label: 'Issue' },
  { id: 'general', label: 'General' },
];

const CATEGORY_STYLES = {
  idea: {
    label: 'Idea',
    className: 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-200 border-indigo-200/80 dark:border-indigo-800/80',
  },
  experience: {
    label: 'Experience',
    className: 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-200 border-emerald-200/80 dark:border-emerald-800/80',
  },
  bug: {
    label: 'Issue',
    className: 'bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-200 border-rose-200/80 dark:border-rose-800/80',
  },
  general: {
    label: 'General',
    className: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
  },
};

const STATUS_STYLES = {
  new: {
    label: 'New',
    dot: 'bg-indigo-500',
    className: 'bg-indigo-50/80 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-200 border-indigo-200/80 dark:border-indigo-800/70',
  },
  reviewed: {
    label: 'Reviewed',
    dot: 'bg-emerald-500',
    className: 'bg-emerald-50/80 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-200 border-emerald-200/80 dark:border-emerald-800/70',
  },
  archived: {
    label: 'Archived',
    dot: 'bg-slate-400',
    className: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700',
  },
};

const formatDateTime = iso => {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return String(iso);
  }
};

function FeedbackInbox() {
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    newCount: 0,
    reviewedCount: 0,
    archivedCount: 0,
    ratedCount: 0,
    averageRating: null,
  });
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      navigate('/auth', { replace: true });
    } else if (!user?.isAdmin) {
      navigate('/dashboard', { replace: true });
    }
  }, [authLoading, isAuthenticated, user, navigate]);

  const loadFeedback = useCallback(async () => {
    if (!user?.isAdmin) return;
    setFetching(true);
    setError('');
    try {
      const data = await feedbackService.list({
        status: statusFilter,
        category: categoryFilter,
        limit: 100,
      });
      setItems(Array.isArray(data.items) ? data.items : []);
      if (data.summary) setSummary(data.summary);
    } catch (err) {
      setError(err.message || 'Could not load feedback.');
    } finally {
      setFetching(false);
    }
  }, [user?.isAdmin, statusFilter, categoryFilter]);

  useEffect(() => {
    if (!authLoading && user?.isAdmin) {
      loadFeedback();
    }
  }, [authLoading, user?.isAdmin, loadFeedback]);

  const handleStatusChange = async (id, nextStatus) => {
    setBusyId(id);
    setError('');
    try {
      await feedbackService.updateStatus(id, nextStatus);
      await loadFeedback();
    } catch (err) {
      setError(err.message || 'Could not update feedback status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async id => {
    setBusyId(id);
    setError('');
    try {
      await feedbackService.remove(id);
      setConfirmDeleteId(null);
      await loadFeedback();
    } catch (err) {
      setError(err.message || 'Could not delete feedback.');
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading || !user?.isAdmin) {
    return (
      <div className="min-h-viewport bg-studio-bg dark:bg-[#0b1020] flex items-center justify-center">
        <div className="w-10 h-10 border-[3px] border-slate-200 dark:border-slate-700 border-t-slate-900 dark:border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-viewport bg-studio-bg dark:bg-[#0b1020] text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#0b1020]/90 sm:backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <Link to="/dashboard" className="hover:opacity-85 transition-opacity shrink-0">
            <BrandLogo size="sm" />
          </Link>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              to="/dashboard"
              className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white whitespace-nowrap"
            >
              ← Dashboard
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-7 sm:py-9 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 text-indigo-600 dark:text-indigo-400 text-xs font-bold uppercase tracking-wider mb-1">
              <InboxIcon className="w-4 h-4" />
              <span>Owner Inbox</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Feedback Inbox
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Ideas, experiences, and bug reports shared by babyreveal.party hosts.
            </p>
          </div>
          <button
            type="button"
            onClick={loadFeedback}
            disabled={fetching}
            className="inline-flex items-center gap-1.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors disabled:opacity-50"
          >
            <ReplayIcon className={`w-3.5 h-3.5 ${fetching ? 'animate-spin' : ''}`} />
            <span>{fetching ? 'Refreshing…' : 'Refresh'}</span>
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="studio-card p-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">New</p>
            <p className="text-2xl font-display font-extrabold tabular-nums text-indigo-600 dark:text-indigo-400 mt-0.5">
              {summary.newCount}
            </p>
          </div>
          <div className="studio-card p-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Reviewed</p>
            <p className="text-2xl font-display font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
              {summary.reviewedCount}
            </p>
          </div>
          <div className="studio-card p-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total</p>
            <p className="text-2xl font-display font-extrabold tabular-nums text-slate-900 dark:text-white mt-0.5">
              {summary.total}
            </p>
          </div>
          <div className="studio-card p-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Avg. Rating</p>
            <p className="text-2xl font-display font-extrabold tabular-nums text-slate-900 dark:text-white mt-0.5 inline-flex items-center gap-1.5">
              {summary.averageRating != null ? (
                <>
                  <span>{summary.averageRating}</span>
                  <StarIcon filled className="w-4 h-4 text-amber-400" />
                </>
              ) : (
                <span className="text-slate-400 dark:text-slate-500">—</span>
              )}
            </p>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="space-y-3">
          <div
            role="tablist"
            aria-label="Filter feedback by status"
            className="flex items-center gap-1 border-b border-slate-200 dark:border-slate-800 overflow-x-auto"
          >
            {STATUS_TABS.map(tab => {
              const selected = statusFilter === tab.id;
              const badgeCount =
                tab.id === 'new'
                  ? summary.newCount
                  : tab.id === 'reviewed'
                    ? summary.reviewedCount
                    : tab.id === 'archived'
                      ? summary.archivedCount
                      : summary.total;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`relative px-3.5 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors ${
                    selected
                      ? 'text-indigo-700 dark:text-indigo-300'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums leading-none ${
                      selected
                        ? 'bg-indigo-100 dark:bg-indigo-900/80 text-indigo-700 dark:text-indigo-200'
                        : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {badgeCount}
                  </span>
                  {selected && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-indigo-600 dark:bg-indigo-400"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by topic">
            {CATEGORY_FILTERS.map(cat => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                      : 'bg-white dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {error && <Alert variant="error">{error}</Alert>}

        {/* Feedback Cards */}
        {fetching && items.length === 0 ? (
          <div className="studio-card p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            Loading feedback…
          </div>
        ) : items.length === 0 ? (
          <div className="studio-card p-10 text-center">
            <div className="w-11 h-11 mx-auto mb-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center">
              <InboxIcon className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">No feedback here yet</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              When hosts share ideas or experiences from their dashboard, they&apos;ll appear right here.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {items.map(item => {
              const catMeta = CATEGORY_STYLES[item.category] || CATEGORY_STYLES.general;
              const statusMeta = STATUS_STYLES[item.status] || STATUS_STYLES.new;
              const isBusy = busyId === item.id;
              const contextParts = [item.context?.page, item.context?.activeTab, item.context?.revealStatus]
                .filter(Boolean)
                .filter((part, idx, arr) => idx === 0 || part !== arr[idx - 1]);

              return (
                <article
                  key={item.id}
                  className="studio-card p-5 space-y-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${catMeta.className}`}>
                        {catMeta.label}
                      </span>
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${statusMeta.className}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
                        {statusMeta.label}
                      </span>
                      {item.rating != null && (
                        <span
                          aria-label={`Rated ${item.rating} out of 5`}
                          className="inline-flex items-center gap-0.5 text-amber-400"
                        >
                          {[1, 2, 3, 4, 5].map(n => (
                            <StarIcon
                              key={n}
                              filled={n <= item.rating}
                              className={`w-3.5 h-3.5 ${n <= item.rating ? 'text-amber-400' : 'text-slate-300 dark:text-slate-700'}`}
                            />
                          ))}
                        </span>
                      )}
                    </div>
                    <time className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatDateTime(item.createdAt)}
                    </time>
                  </div>

                  <p className="text-sm text-slate-800 dark:text-slate-100 whitespace-pre-wrap break-words leading-relaxed">
                    {item.message}
                  </p>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400 min-w-0">
                      {item.contactEmail ? (
                        <a
                          href={`mailto:${item.contactEmail}?subject=${encodeURIComponent('Re: Your babyreveal.party feedback')}`}
                          className="inline-flex items-center gap-1.5 font-medium text-indigo-700 dark:text-indigo-300 hover:underline break-all"
                        >
                          <EnvelopeIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>{item.contactEmail}</span>
                        </a>
                      ) : (
                        <span>Anonymous · no reply requested</span>
                      )}
                      {contextParts.length > 0 && (
                        <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                          {contextParts.join(' · ')}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {item.status !== 'reviewed' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(item.id, 'reviewed')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-200 border border-emerald-200/80 dark:border-emerald-800/80 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 disabled:opacity-50 transition-colors"
                        >
                          <CheckIcon className="w-3.5 h-3.5" />
                          <span>Mark reviewed</span>
                        </button>
                      )}
                      {item.status !== 'new' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(item.id, 'new')}
                          className="px-3 py-1.5 rounded-full text-xs font-semibold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 disabled:opacity-50 transition-colors"
                        >
                          Mark new
                        </button>
                      )}
                      {item.status !== 'archived' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(item.id, 'archived')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 disabled:opacity-50 transition-colors"
                        >
                          <ArchiveIcon className="w-3.5 h-3.5" />
                          <span>Archive</span>
                        </button>
                      )}
                      {confirmDeleteId === item.id ? (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(item.id)}
                            className="px-3 py-1.5 rounded-full text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50 transition-colors"
                          >
                            Confirm delete
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1.5 rounded-full text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(item.id)}
                          aria-label="Delete feedback"
                          className="p-1.5 rounded-full text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors disabled:opacity-50"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default FeedbackInbox;
