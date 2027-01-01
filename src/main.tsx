import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const CANONICAL_ORIGIN = 'https://sukartronics.ai.studio';

// Dynamically configure canonical & og:url tags for accurate search & AdSense indexing
function syncSeoCanonicalMetadata() {
  try {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const rawPath = window.location.pathname.replace(/\/+$/, '');
    const normalizedPath = rawPath === '' || rawPath === '/index.html' ? '/' : rawPath;
    const canonicalUrl = `${CANONICAL_ORIGIN}${normalizedPath}`;

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.content = canonicalUrl;
  } catch {
    // Ignore restricted DOM environments
  }
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('Sukartronics runtime error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-dvh bg-[#F6F4EE] dark:bg-[#06080C] text-[#111318] dark:text-[#F2F4F8] flex items-center justify-center p-6">
          <div className="sk-surface-elevated max-w-lg w-full rounded-2xl p-7 space-y-4">
            <h1 className="font-display text-xl font-bold tracking-tight">
              Sukartronics — Circuit Simulator &amp; Electronics Workbench
            </h1>
            <p className="text-sm text-[#525763] dark:text-[#9AA3B5] leading-relaxed">
              The interactive workbench hit an unexpected browser error. Your saved circuits remain safe in browser storage. Reload to restore the full workspace.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="sk-btn-primary inline-flex items-center px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
            >
              Reload Sukartronics
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}

syncSeoCanonicalMetadata();

createRoot(document.getElementById('root')!).render(
  <RootErrorBoundary>
    <App />
  </RootErrorBoundary>
);
