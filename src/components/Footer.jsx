import React from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo';

const Footer = () => {
  return (
    <footer className="border-t border-slate-200/80 bg-white">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BrandLogo size="sm" />
          <span className="text-slate-400 text-xs">· Made with ❤️ in Canada</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-medium text-slate-500">
          <Link to="/about" className="hover:text-slate-900 transition-colors">
            About Us
          </Link>
          <Link to="/privacy" className="hover:text-slate-900 transition-colors">
            Privacy
          </Link>
          <Link to="/disclaimer" className="hover:text-slate-900 transition-colors">
            Terms
          </Link>
          <a
            href="https://buymeacoffee.com/babyreveal.party"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-amber-700 transition-colors inline-flex items-center gap-1"
          >
            <span aria-hidden="true">☕</span>
            Support us
          </a>
        </div>
        <span className="text-slate-400 text-xs">
          &copy; {new Date().getFullYear()} babyreveal.party
        </span>
      </div>
    </footer>
  );
};

export default Footer;
