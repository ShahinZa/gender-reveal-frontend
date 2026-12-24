import React, { useState } from 'react';
import { CloseIcon } from './Icons';

/**
 * Optional zero-friction Guest Name Chip (Google Meet lobby style).
 * Lets guests optionally share their first name so it appears on live hearts,
 * room presence, and voting results without blocking anyone from joining.
 */
const GuestNameChip = ({ name = '', onSave }) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);

  const openEditor = () => {
    setDraft(name);
    setEditing(true);
  };

  const handleSubmit = e => {
    e.preventDefault();
    const cleaned = draft
      .replace(/[\u0000-\u001F\u007F<>]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 24);
    onSave?.(cleaned);
    setEditing(false);
  };

  if (editing) {
    return (
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xs mx-auto flex items-center gap-1.5 rounded-full bg-white/[0.12] sm:bg-white/[0.1] border border-white/20 pl-3.5 pr-1.5 py-1.5 sm:backdrop-blur-xl animate-fade-in"
      >
        <input
          type="text"
          value={draft}
          onChange={e => setDraft(e.target.value)}
          maxLength={24}
          aria-label="Your name (optional)"
          placeholder="Your name (e.g. Aunt Sarah)"
          autoFocus
          className="flex-1 min-w-0 bg-transparent text-white placeholder-white/45 text-xs sm:text-sm focus:outline-none"
        />
        <button
          type="submit"
          className="px-3 py-1 rounded-full bg-white text-slate-900 font-semibold text-xs hover:bg-slate-100 transition-colors shrink-0"
        >
          Save
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          aria-label="Cancel name"
          className="p-1 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors shrink-0"
        >
          <CloseIcon className="w-3.5 h-3.5" />
        </button>
      </form>
    );
  }

  return (
    <div className="flex justify-center">
      <button
        type="button"
        onClick={openEditor}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors sm:backdrop-blur-md ${
          name
            ? 'bg-white/[0.09] border-white/20 text-white/90 hover:bg-white/15'
            : 'bg-white/[0.05] border-white/15 text-white/65 hover:text-white hover:bg-white/10 hover:border-white/25'
        }`}
      >
        <svg className="w-3.5 h-3.5 text-indigo-300 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.85} viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
        {name ? (
          <span>
            Joining as <strong className="font-semibold text-white">{name}</strong>
            <span className="text-white/45 ml-1.5">· Edit</span>
          </span>
        ) : (
          <span>Add your name (optional)</span>
        )}
      </button>
    </div>
  );
};

export default GuestNameChip;
