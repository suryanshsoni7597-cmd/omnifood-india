import { Component } from 'react';
import { TriangleAlert } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center"
          style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
          <div className="w-20 h-20 rounded-full bg-red-500/10 text-red-400 flex items-center justify-center mb-6"><TriangleAlert size={36} strokeWidth={1.75} /></div>
          <h1 className="font-display text-3xl font-bold tracking-tight mb-3">Something went wrong</h1>
          <p className="text-slate-500 mb-8 max-w-sm">An unexpected error occurred. Please try refreshing the page.</p>
          <div className="flex gap-3">
            <button onClick={() => window.location.reload()}
              className="btn-brand px-6 py-2.5 text-sm">
              Refresh page
            </button>
            <a href="/" className="btn-outline px-6 py-2.5 text-sm">
              Go home
            </a>
          </div>
          {import.meta.env.DEV && (
            <pre className="mt-8 text-xs text-red-400 text-left bg-red-500/10 p-4 rounded-xl max-w-2xl overflow-auto">
              {this.state.error?.toString()}
            </pre>
          )}
        </div>
      );
    }
    return this.props.children;
  }
}
