import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Input, Alert } from './common';
import {
  ShieldCheckIcon,
  KeyIcon,
  LinkIcon,
  TrashIcon,
  CloseIcon,
  LockIcon,
  InboxIcon,
  FeedbackIcon,
} from './Icons';
import useDialog from '../hooks/useDialog';

const scorePassword = pw => {
  if (!pw) return { score: 0, label: '', color: 'bg-slate-200 dark:bg-slate-700' };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-rose-500' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-500' };
  if (score === 3) return { score: 3, label: 'Good', color: 'bg-indigo-500' };
  return { score: 4, label: 'Strong', color: 'bg-emerald-500' };
};

export default function AccountMenu({
  user,
  status,
  onOpenFeedback,
  onOpenFeedbackInbox,
  onSignOut,
  onSignOutAll,
  onChangePassword,
  onRegenerateCodes,
  onDeleteAccount,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [securityOpen, setSecurityOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('password'); // 'password' | 'links' | 'danger'

  // Change password state
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');

  // Regenerate codes state
  const [regenBusy, setRegenBusy] = useState(false);
  const [regenMsg, setRegenMsg] = useState('');
  const [regenErr, setRegenErr] = useState('');

  // Delete account state
  const [deletePw, setDeletePw] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteErr, setDeleteErr] = useState('');

  const menuContainerRef = useRef(null);
  const modalRef = useRef(null);
  const closeSecurity = useCallback(() => {
    setSecurityOpen(false);
    setPwError('');
    setPwSuccess('');
    setRegenMsg('');
    setRegenErr('');
    setDeleteErr('');
    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
    setDeletePw('');
  }, []);

  useDialog(modalRef, securityOpen, closeSecurity);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = e => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const onKey = e => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const strength = scorePassword(newPw);

  const handlePasswordSubmit = async e => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');
    if (newPw.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    if (newPw !== confirmPw) {
      setPwError('New passwords do not match.');
      return;
    }
    setPwBusy(true);
    try {
      await onChangePassword(currentPw, newPw);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      setPwSuccess('Password updated! All other devices have been signed out.');
    } catch (err) {
      setPwError(err.message || 'Could not update password.');
    } finally {
      setPwBusy(false);
    }
  };

  const handleRegenerate = async () => {
    setRegenBusy(true);
    setRegenErr('');
    setRegenMsg('');
    try {
      await onRegenerateCodes();
      setRegenMsg('Fresh Secret Keeper and Guest Reveal links generated! Any previous links are now invalid.');
    } catch (err) {
      setRegenErr(err.message || 'Could not regenerate links.');
    } finally {
      setRegenBusy(false);
    }
  };

  const handleDeleteSubmit = async e => {
    e.preventDefault();
    setDeleteErr('');
    if (!deletePw) {
      setDeleteErr('Enter your password to confirm deletion.');
      return;
    }
    setDeleteBusy(true);
    try {
      await onDeleteAccount(deletePw);
    } catch (err) {
      setDeleteErr(err.message || 'Could not delete account.');
      setDeleteBusy(false);
    }
  };

  const initial = (user?.email || 'U').charAt(0).toUpperCase();

  const tabs = [
    { id: 'password', label: 'Password', Icon: KeyIcon },
    { id: 'links', label: 'Private Links', Icon: LinkIcon },
    { id: 'danger', label: 'Delete', Icon: TrashIcon },
  ];

  // Rendered into document.body via portal so sticky header backdrop-filter never traps position:fixed
  const securityModal =
    securityOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-slate-950/60 dark:bg-black/75 backdrop-blur-sm overflow-y-auto"
            onClick={closeSecurity}
          >
            <div
              ref={modalRef}
              role="dialog"
              aria-modal="true"
              aria-label="Account and Security"
              className="my-auto bg-white dark:bg-[#131b2e] rounded-3xl border border-slate-200 dark:border-slate-700/80 shadow-2xl max-w-md w-full overflow-hidden animate-fade-in"
              onClick={e => e.stopPropagation()}
            >
              {/* Google-style Modal Header Banner */}
              <div className="px-6 pt-6 pb-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-pink-600 text-white font-display font-bold text-base flex items-center justify-center shrink-0 shadow-sm">
                      {initial}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-tight">
                        Account &amp; Security
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{user.email}</p>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 mt-1">
                        <ShieldCheckIcon className="w-3.5 h-3.5" />
                        Encrypted session active
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={closeSecurity}
                    aria-label="Close security settings"
                    className="p-2 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors shrink-0"
                  >
                    <CloseIcon className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-6 max-h-[calc(90svh-120px)] overflow-y-auto">
                {/* Segmented Icon Tabs */}
                <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/90 mb-5 text-xs font-semibold">
                  {tabs.map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveTab(id)}
                      className={`py-2 px-2 rounded-xl inline-flex items-center justify-center gap-1.5 transition-all ${
                        activeTab === id
                          ? id === 'danger'
                            ? 'bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-300 shadow-studio-sm'
                            : 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-studio-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{label}</span>
                    </button>
                  ))}
                </div>

                {activeTab === 'password' && (
                  <form onSubmit={handlePasswordSubmit}>
                    <Input
                      type="password"
                      label="Current password"
                      value={currentPw}
                      onChange={e => setCurrentPw(e.target.value)}
                      autoComplete="current-password"
                      required
                    />
                    <Input
                      type="password"
                      label="New password"
                      value={newPw}
                      onChange={e => setNewPw(e.target.value)}
                      autoComplete="new-password"
                      minLength={6}
                      required
                    />
                    {newPw.length > 0 && (
                      <div className="-mt-2 mb-4">
                        <div className="grid grid-cols-4 gap-1 mb-1">
                          {[1, 2, 3, 4].map(n => (
                            <div
                              key={n}
                              className={`h-1.5 rounded-full transition-colors ${
                                n <= strength.score ? strength.color : 'bg-slate-200 dark:bg-slate-700'
                              }`}
                            />
                          ))}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Strength: <strong className="text-slate-700 dark:text-slate-200">{strength.label}</strong>
                        </p>
                      </div>
                    )}
                    <Input
                      type="password"
                      label="Confirm new password"
                      value={confirmPw}
                      onChange={e => setConfirmPw(e.target.value)}
                      autoComplete="new-password"
                      required
                    />
                    {pwError && <Alert variant="error">{pwError}</Alert>}
                    {pwSuccess && <Alert variant="success">{pwSuccess}</Alert>}
                    <button type="submit" disabled={pwBusy} className="btn-primary w-full text-sm mt-1">
                      {pwBusy ? 'Updating…' : 'Update password'}
                    </button>
                  </form>
                )}

                {activeTab === 'links' && (
                  <div className="space-y-4">
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      Shared a link with the wrong person by mistake? Generate fresh Secret Keeper and Guest Reveal links anytime before the gender is saved.
                    </p>
                    {status?.isSet ? (
                      <Alert variant="info">
                        Private links can’t be regenerated after the gender is saved.
                      </Alert>
                    ) : (
                      <>
                        {regenErr && <Alert variant="error">{regenErr}</Alert>}
                        {regenMsg && <Alert variant="success">{regenMsg}</Alert>}
                        <button
                          type="button"
                          disabled={regenBusy}
                          onClick={handleRegenerate}
                          className="btn-primary w-full text-sm"
                        >
                          {regenBusy ? 'Regenerating…' : 'Generate fresh private links'}
                        </button>
                      </>
                    )}
                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Active sessions</p>
                      <button
                        type="button"
                        onClick={() => {
                          closeSecurity();
                          onSignOutAll();
                        }}
                        className="btn-secondary w-full text-xs py-2.5 inline-flex items-center justify-center gap-2"
                      >
                        <LockIcon className="w-3.5 h-3.5" />
                        Sign out of all devices
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === 'danger' && (
                  <form onSubmit={handleDeleteSubmit} className="space-y-3">
                    <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/80 p-4 text-xs text-rose-900 dark:text-rose-200 leading-relaxed">
                      <strong>Permanent action:</strong> Deleting your account immediately erases your email, encrypted gender selection, custom audio, and guest votes. This cannot be undone.
                    </div>
                    <Input
                      type="password"
                      label="Confirm with your password"
                      value={deletePw}
                      onChange={e => setDeletePw(e.target.value)}
                      autoComplete="current-password"
                      required
                    />
                    {deleteErr && <Alert variant="error">{deleteErr}</Alert>}
                    <button
                      type="submit"
                      disabled={deleteBusy}
                      className="w-full py-3 px-5 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm transition-colors disabled:opacity-50"
                    >
                      {deleteBusy ? 'Deleting…' : 'Delete my account permanently'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div ref={menuContainerRef} className="relative flex items-center gap-1.5 sm:gap-2 shrink-0">
      <button
        type="button"
        onClick={() => setMenuOpen(o => !o)}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-label="Account menu"
        className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200/80 dark:hover:bg-slate-700/90 pl-1 pr-2 sm:pl-1.5 sm:pr-3 py-1 transition-colors max-w-[230px]"
      >
        <span className="w-7 h-7 rounded-full bg-slate-900 dark:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center shrink-0">
          {initial}
        </span>
        <span className="hidden sm:inline text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
          {user.email}
        </span>
        <svg className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      <button
        type="button"
        onClick={onSignOut}
        className="hidden sm:inline-flex text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium px-3 py-2 rounded-full transition-colors whitespace-nowrap"
      >
        Sign Out
      </button>

      {/* Google-style Account Popover */}
      {menuOpen && (
        <div
          role="menu"
          className="absolute right-0 top-12 z-50 w-72 sm:w-80 rounded-3xl bg-white dark:bg-[#131b2e] border border-slate-200 dark:border-slate-700/90 shadow-studio-lg p-4 animate-fade-in"
        >
          <div className="text-center pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="w-12 h-12 mx-auto rounded-full bg-gradient-to-br from-indigo-600 to-pink-600 text-white font-display font-bold text-lg flex items-center justify-center mb-2">
              {initial}
            </div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate px-2">{user.email}</p>
            <p className="inline-flex items-center justify-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400 font-medium mt-1">
              <ShieldCheckIcon className="w-3.5 h-3.5" />
              Signed in securely
            </p>

            <div>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setActiveTab('password');
                  setSecurityOpen(true);
                }}
                className="mt-3 px-4 py-2 rounded-full border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors"
              >
                Manage Account &amp; Security
              </button>
            </div>
          </div>

          <div className="pt-2 space-y-1">
            {onOpenFeedback && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenFeedback();
                }}
                className="w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 transition-colors"
              >
                <FeedbackIcon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                Send feedback
              </button>
            )}
            {onOpenFeedbackInbox && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenFeedbackInbox();
                }}
                className="w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 flex items-center gap-2.5 transition-colors"
              >
                <InboxIcon className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                Feedback Inbox
              </button>
            )}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                onSignOut();
              }}
              className="w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 transition-colors"
            >
              <svg className="w-4 h-4 text-slate-500 dark:text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Sign out of this device
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                onSignOutAll();
              }}
              className="w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/60 flex items-center gap-2.5 transition-colors"
            >
              <LockIcon className="w-4 h-4 text-rose-500 dark:text-rose-400" />
              Sign out of all devices
            </button>
          </div>
        </div>
      )}

      {securityModal}
    </div>
  );
}
