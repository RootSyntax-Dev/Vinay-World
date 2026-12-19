import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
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

  override render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen flex items-center justify-center px-6 bg-[var(--bg)] text-[var(--text)]">
          <div className="max-w-md w-full border border-[var(--border)] p-8 space-y-4">
            <p className="font-mono text-xs text-[var(--text-muted)]">Display Notice</p>
            <h1 className="font-display text-3xl font-medium">
              Something interrupted this view.
            </h1>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Please reload the page to return to the archive.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-2 px-5 py-2.5 text-sm font-medium bg-[var(--text)] text-[var(--bg)] hover:opacity-90 transition-opacity cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
