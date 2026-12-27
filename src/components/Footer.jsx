import React from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo';
import { HeartSolidIcon, CoffeeIcon } from './Icons';

const Footer = () => {
  return (
    <footer className="border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0e1526]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BrandLogo size="sm" />
          <span className="inline-flex items-center gap-1 text-slate-400 dark:text-slate-500 text-xs">
            <span>· Made with</span>
            <HeartSolidIcon className="w-3.5 h-3.5 text-rose-500" />
            <span>in Canada</span>
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <Link to="/about" className="hover:text-slate-900 dark:hover:text-white transition-colors">
            About Us
          </Link>
          <Link to="/privacy" className="hover:text-slate-900 dark:hover:text-white transition-colors">
            Privacy
          </Link>
          <Link to="/disclaimer" className="hover:text-slate-900 dark:hover:text-white transition-colors">
            Terms
          </Link>
          <Link to="/mcp" className="hover:text-slate-900 dark:hover:text-white transition-colors">
            MCP
          </Link>
          <a
            href="https://buymeacoffee.com/babyreveal.party"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-amber-700 dark:hover:text-amber-400 transition-colors inline-flex items-center gap-1.5"
          >
            <CoffeeIcon className="w-3.5 h-3.5" />
            Support us
          </a>
        </div>
        <span className="text-slate-400 dark:text-slate-500 text-xs">
          &copy; {new Date().getFullYear()} babyreveal.party
        </span>
      </div>
    </footer>
  );
};

export default Footer;
