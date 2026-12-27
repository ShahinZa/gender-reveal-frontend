import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';
import ThemeToggle from '../components/ThemeToggle';
import Footer from '../components/Footer';
import { LinkIcon, ShieldCheckIcon, CheckIcon } from '../components/Icons';

const API_BASE = (import.meta.env.VITE_API_URL || 'https://backend.babyreveal.party').replace(/\/+$/, '');
const MCP_URL = `${API_BASE}/mcp`;
const MCP_CONFIG = JSON.stringify(
  {
    mcpServers: {
      babyreveal: {
        url: MCP_URL,
      },
    },
  },
  null,
  2
);

const copyText = async (text) => {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
};

function CopyButton({ value, label }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const handleCopy = async () => {
    const ok = await copyText(value);
    if (!ok) return;
    setCopied(true);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={label}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-colors shrink-0"
    >
      <span className="sr-only" aria-live="polite">
        {copied ? 'Copied to clipboard' : ''}
      </span>
      {copied ? (
        <>
          <CheckIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          Copied
        </>
      ) : (
        'Copy'
      )}
    </button>
  );
}

function McpPage() {
  return (
    <div className="min-h-viewport bg-studio-bg dark:bg-[#0b1020] text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
      <header className="bg-white dark:bg-[#0e1526] border-b border-slate-200/80 dark:border-slate-800 transition-colors">
        <div className="max-w-3xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-2">
          <Link to="/" className="shrink-0">
            <BrandLogo size="sm" />
          </Link>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link to="/" className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white whitespace-nowrap">
              ← <span className="hidden sm:inline">Back </span>Home
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl mx-auto w-full px-5 sm:px-8 py-12">
        <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-2">MCP Server</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mb-8">
          Optional remote endpoint for connecting an AI agent to create and manage a baby reveal.
        </p>

        <div className="space-y-5">
          <section className="studio-card p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <LinkIcon className="w-4 h-4" />
              </span>
              Endpoint &amp; Config
            </h2>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3.5 py-2.5 mb-4">
              <code className="text-xs sm:text-sm font-mono text-slate-800 dark:text-slate-100 break-all">
                {MCP_URL}
              </code>
              <CopyButton value={MCP_URL} label="Copy MCP endpoint URL" />
            </div>
            <div className="relative rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 p-4">
              <div className="absolute top-3 right-3">
                <CopyButton value={MCP_CONFIG} label="Copy MCP JSON configuration" />
              </div>
              <pre className="text-xs font-mono text-slate-800 dark:text-slate-100 overflow-x-auto pr-16">
                <code>{MCP_CONFIG}</code>
              </pre>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 leading-relaxed">
              Stateless Streamable HTTP (<code className="font-mono">POST /mcp</code>). Custom MP3 audio uploads stay in the web dashboard.
            </p>
          </section>

          <section className="studio-card p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <ShieldCheckIcon className="w-4 h-4" />
              </span>
              Auth &amp; Spoiler Safety
            </h2>
            <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
              Host actions accept an <code className="font-mono text-xs">Authorization: Bearer &lt;token&gt;</code> header or the token returned when creating or signing into a reveal. The MCP server never returns the decrypted gender or unmasks surprise multiples before the reveal, so an AI agent cannot spoil the surprise. Share <code className="font-mono text-xs">/secret/&lt;code&gt;</code> only with your Secret Keeper.
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default McpPage;
