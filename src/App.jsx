import React, { Component, lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import BrandLogo from './components/BrandLogo';
import Home from './pages/Home';

const RELOAD_GUARD_KEY = 'br_chunk_reload_at';

const lazyWithRetry = importer =>
  lazy(() =>
    importer().catch(err => {
      try {
        const last = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) || '0');
        if (Date.now() - last > 15000) {
          sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()));
          window.location.reload();
          return new Promise(() => {});
        }
      } catch {
        // Ignore storage errors
      }
      throw err;
    })
  );

const AuthPage = lazyWithRetry(() => import('./pages/AuthPage'));
const Dashboard = lazyWithRetry(() => import('./pages/Dashboard'));
const DoctorPage = lazyWithRetry(() => import('./pages/DoctorPage'));
const RevealPage = lazyWithRetry(() => import('./pages/RevealPage'));
const PrivacyPolicy = lazyWithRetry(() => import('./pages/PrivacyPolicy'));
const About = lazyWithRetry(() => import('./pages/About'));
const Disclaimer = lazyWithRetry(() => import('./pages/Disclaimer'));
const McpPage = lazyWithRetry(() => import('./pages/McpPage'));
const FeedbackInbox = lazyWithRetry(() => import('./pages/FeedbackInbox'));

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-viewport bg-studio-bg dark:bg-[#0b1020] flex items-center justify-center px-5 text-center transition-colors">
          <div className="max-w-md w-full studio-card p-8">
            <div className="flex justify-center mb-5">
              <BrandLogo />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
              A fresh update is ready
            </h1>
            <p className="text-slate-600 dark:text-slate-300 text-sm mb-6">
              Reload the page to load the latest version of babyreveal.party.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-primary inline-flex"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function NotFoundPage() {
  return (
    <div className="min-h-viewport bg-studio-bg dark:bg-[#0b1020] flex items-center justify-center px-5 text-center transition-colors">
      <div className="max-w-md w-full studio-card p-8">
        <div className="flex justify-center mb-5">
          <BrandLogo />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-2">This page isn’t here</h1>
        <p className="text-slate-600 dark:text-slate-300 text-sm mb-6">
          Check your invite link or head back home to create a reveal.
        </p>
        <Link to="/" className="btn-primary inline-flex">
          Back to home
        </Link>
      </div>
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <Router>
            <Suspense
              fallback={
                <div role="status" className="min-h-viewport bg-studio-bg dark:bg-[#0b1020] flex items-center justify-center text-slate-500 dark:text-slate-400 text-sm font-medium">
                  Loading…
                </div>
              }
            >
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/admin/feedback" element={<FeedbackInbox />} />
                <Route path="/secret/:code" element={<DoctorPage />} />
                <Route path="/reveal/:code" element={<RevealPage />} />
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/about" element={<About />} />
                <Route path="/disclaimer" element={<Disclaimer />} />
                <Route path="/mcp" element={<McpPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </Router>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
