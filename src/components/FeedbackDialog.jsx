import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import feedbackService from '../api/feedbackService';
import useDialog from '../hooks/useDialog';
import { Alert } from './common';
import {
  FeedbackIcon,
  CloseIcon,
  CheckIcon,
  LightbulbIcon,
  HeartSolidIcon,
  AlertTriangleIcon,
  StarIcon,
  EnvelopeIcon,
  ShieldLockIcon,
} from './Icons';

const TOPICS = [
  { id: 'idea', label: 'Share an idea', Icon: LightbulbIcon },
  { id: 'experience', label: 'My experience', Icon: HeartSolidIcon },
  { id: 'bug', label: 'Report an issue', Icon: AlertTriangleIcon },
];

const PLACEHOLDERS = {
  idea: 'What feature or improvement would make your reveal even better?',
  experience: 'How did setting up or sharing your reveal feel?',
  bug: 'What happened, and what did you expect to happen?',
  general: 'Share an idea, your experience, or anything we can improve…',
};

const RATING_LABELS = {
  1: 'Needs work',
  2: 'Fair',
  3: 'Good',
  4: 'Great',
  5: 'Love it',
};

const MAX_LENGTH = 1500;
const MIN_LENGTH = 3;

export default function FeedbackDialog({ open, onClose, userEmail, context }) {
  const [category, setCategory] = useState(null); // null => 'general'
  const [rating, setRating] = useState(null);
  const [hoverRating, setHoverRating] = useState(0);
  const [message, setMessage] = useState('');
  const [allowContact, setAllowContact] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const dialogRef = useRef(null);

  const resetForm = useCallback(() => {
    setCategory(null);
    setRating(null);
    setHoverRating(0);
    setMessage('');
    setAllowContact(true);
    setError('');
    setSubmitted(false);
  }, []);

  const handleClose = useCallback(() => {
    if (submitting) return;
    onClose();
  }, [onClose, submitting]);

  // Reset confirmation view cleanly after the dialog closes
  useEffect(() => {
    if (!open) {
      setError('');
      setHoverRating(0);
      if (submitted) {
        setSubmitted(false);
      }
    }
  }, [open, submitted]);

  useDialog(dialogRef, open, handleClose);

  if (!open || typeof document === 'undefined') return null;

  const trimmed = message.trim();
  const canSubmit = trimmed.length >= MIN_LENGTH && trimmed.length <= MAX_LENGTH && !submitting;
  const activeRating = hoverRating || rating || 0;
  const placeholder = PLACEHOLDERS[category || 'general'];

  const handleSubmit = async e => {
    e.preventDefault();
    if (trimmed.length < MIN_LENGTH) {
      setError('Please write a short note (at least 3 characters) before sending.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await feedbackService.submit({
        category: category || 'general',
        rating,
        message: trimmed,
        allowContact: Boolean(allowContact && userEmail),
        context: context || { page: 'dashboard' },
      });
      setSubmitted(true);
      setMessage('');
      setCategory(null);
      setRating(null);
      setHoverRating(0);
    } catch (err) {
      setError(err.message || 'Could not send feedback right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-slate-950/60 dark:bg-black/75 backdrop-blur-sm overflow-y-auto"
      onClick={handleClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="feedback-dialog-title"
        className="my-auto bg-white dark:bg-[#131b2e] rounded-3xl border border-slate-200 dark:border-slate-700/80 shadow-2xl max-w-md w-full overflow-hidden animate-fade-in"
        onClick={e => e.stopPropagation()}
      >
        {/* Google Material 3 Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
              <FeedbackIcon className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="feedback-dialog-title"
                className="text-base font-bold text-slate-900 dark:text-white leading-tight"
              >
                Send feedback
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                Help us improve babyreveal.party
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            aria-label="Close feedback dialog"
            className="p-2 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors shrink-0 disabled:opacity-40"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 max-h-[calc(90svh-88px)] overflow-y-auto">
          {submitted ? (
            <div className="text-center py-3 animate-fade-in">
              <div className="w-12 h-12 mx-auto mb-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <CheckIcon className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1.5">
                Thank you for your feedback
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xs mx-auto mb-6">
                We read every message personally and use your ideas to make reveals even smoother for expecting families.
              </p>
              <div className="flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={resetForm}
                  className="btn-secondary py-2.5 px-4 text-xs sm:text-sm"
                >
                  Send another
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  data-autofocus
                  className="btn-primary py-2.5 px-6 text-xs sm:text-sm"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Optional Topic Chips */}
              <div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  What&apos;s this about?{' '}
                  <span className="font-normal text-slate-400 dark:text-slate-500">(optional)</span>
                </p>
                <div
                  role="group"
                  aria-label="Feedback topic"
                  className="flex flex-wrap gap-2"
                >
                  {TOPICS.map(({ id, label, Icon }) => {
                    const selected = category === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setCategory(prev => (prev === id ? null : id))}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                          selected
                            ? 'bg-indigo-50 dark:bg-indigo-950/80 border-indigo-400 dark:border-indigo-500 text-indigo-700 dark:text-indigo-200 shadow-studio-sm'
                            : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Message Input */}
              <div>
                <label
                  htmlFor="feedback-message"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Your message
                </label>
                <textarea
                  id="feedback-message"
                  data-autofocus
                  rows={4}
                  maxLength={MAX_LENGTH}
                  value={message}
                  onChange={e => {
                    setMessage(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder={placeholder}
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 resize-y min-h-[108px] transition-colors"
                />
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Don&apos;t include sensitive personal info or passwords.</span>
                  <span
                    className={`tabular-nums shrink-0 ${
                      message.length >= MAX_LENGTH - 100 ? 'text-amber-600 dark:text-amber-400 font-semibold' : ''
                    }`}
                  >
                    {message.length}/{MAX_LENGTH}
                  </span>
                </div>
              </div>

              {/* Optional Experience Rating */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/45 px-3.5 py-2.5">
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Experience
                  </span>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500 ml-1.5">
                    {activeRating ? RATING_LABELS[activeRating] : '(optional)'}
                  </span>
                </div>
                <div
                  role="group"
                  aria-label="Rate your experience"
                  className="inline-flex items-center gap-0.5"
                  onMouseLeave={() => setHoverRating(0)}
                >
                  {[1, 2, 3, 4, 5].map(star => {
                    const isFilled = star <= activeRating;
                    return (
                      <button
                        key={star}
                        type="button"
                        aria-label={`Rate ${star} out of 5`}
                        aria-pressed={rating === star}
                        title={RATING_LABELS[star]}
                        onMouseEnter={() => setHoverRating(star)}
                        onClick={() => setRating(prev => (prev === star ? null : star))}
                        className={`p-1 rounded-lg transition-colors ${
                          isFilled
                            ? 'text-amber-400 hover:text-amber-500'
                            : 'text-slate-300 dark:text-slate-600 hover:text-amber-400'
                        }`}
                      >
                        <StarIcon filled={isFilled} className="w-5 h-5" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Material 3 Email Sharing / Anonymous Toggle Switch */}
              {userEmail && (
                <label
                  className={`flex items-center justify-between gap-3 cursor-pointer select-none rounded-2xl border px-3.5 py-3 transition-all ${
                    allowContact
                      ? 'border-indigo-200/90 dark:border-indigo-800/70 bg-indigo-50/45 dark:bg-indigo-950/30 hover:border-indigo-300 dark:hover:border-indigo-700'
                      : 'border-slate-200/90 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        allowContact
                          ? 'bg-indigo-100 dark:bg-indigo-900/70 text-indigo-600 dark:text-indigo-300'
                          : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {allowContact ? (
                        <EnvelopeIcon className="w-4 h-4" />
                      ) : (
                        <ShieldLockIcon className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <span className="block text-xs font-semibold text-slate-800 dark:text-slate-100 leading-snug">
                        {allowContact ? 'Include my email for follow-up' : 'Sending anonymously'}
                      </span>
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5 break-all">
                        {allowContact ? (
                          <>
                            <span className="font-medium text-slate-700 dark:text-slate-200">{userEmail}</span>
                            {' · '}Turn off to stay anonymous
                          </>
                        ) : (
                          'Your email will not be shared with this feedback.'
                        )}
                      </span>
                    </div>
                  </div>

                  <span className="relative inline-flex items-center shrink-0 w-10 h-6">
                    <input
                      type="checkbox"
                      checked={allowContact}
                      onChange={e => setAllowContact(e.target.checked)}
                      className="peer absolute inset-0 z-10 w-full h-full opacity-0 cursor-pointer m-0"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none w-10 h-6 rounded-full bg-slate-300 dark:bg-slate-700 peer-checked:bg-indigo-600 dark:peer-checked:bg-indigo-500 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500 peer-focus-visible:ring-offset-2 dark:peer-focus-visible:ring-offset-[#131b2e]"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-1 top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-4"
                    />
                  </span>
                </label>
              )}

              {error && <Alert variant="error">{error}</Alert>}

              <div className="pt-1 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={submitting}
                  className="btn-secondary py-2.5 px-5 text-xs sm:text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!canSubmit}
                  className="btn-primary py-2.5 px-5 text-xs sm:text-sm"
                >
                  {submitting ? 'Sending…' : 'Send feedback'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
