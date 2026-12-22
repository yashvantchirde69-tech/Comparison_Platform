import React from 'react';
import { MyPlatformLogo } from './MyPlatformLogo';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught:', error);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  handleGoHome = () => {
    this.setState({ hasError: false, message: '' });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-8 text-center shadow-lg space-y-5 animate-modal-in">
            <div className="flex justify-center">
              <MyPlatformLogo size="md" />
            </div>
            <div className="space-y-2">
              <p className="font-mono text-xs font-semibold text-[#DC2626] dark:text-red-400">
                Display Error
              </p>
              <h1 className="text-xl font-bold text-[#0F172A] dark:text-white">
                Something interrupted this view
              </h1>
              <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
                We caught an unexpected error so the rest of your data stays safe. Try recovering this view, return home, or reload the page.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={this.handleReset}
                className="px-4 py-2.5 bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-700 text-[#0F172A] dark:text-white text-sm font-semibold rounded-lg mp-btn-press cursor-pointer"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="px-4 py-2.5 bg-[#172554] hover:bg-[#1E3A8A] text-white text-sm font-semibold rounded-lg mp-btn-press cursor-pointer"
              >
                Back to Home
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg mp-btn-press cursor-pointer"
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
