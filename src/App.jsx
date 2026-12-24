import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import BrandLogo from './components/BrandLogo';

const Home = lazy(() => import('./pages/Home'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const DoctorPage = lazy(() => import('./pages/DoctorPage'));
const RevealPage = lazy(() => import('./pages/RevealPage'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const About = lazy(() => import('./pages/About'));
const Disclaimer = lazy(() => import('./pages/Disclaimer'));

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
              <Route path="/secret/:code" element={<DoctorPage />} />
              <Route path="/reveal/:code" element={<RevealPage />} />
              <Route path="/privacy" element={<PrivacyPolicy />} />
              <Route path="/about" element={<About />} />
              <Route path="/disclaimer" element={<Disclaimer />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
