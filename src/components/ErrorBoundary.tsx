import React from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('EKASA ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[260px] items-center justify-center p-6">
          <div className="max-w-lg rounded-xl border border-[#B42318]/40 bg-[#FEF2F2] p-6 text-[#1A1A1A]">
            <div className="flex items-center gap-2 text-[#B42318]">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h2 className="font-display text-[18px] font-semibold">
                Something interrupted this view
              </h2>
            </div>
            <p className="mt-2 break-words text-[13px] text-[#6E655C]">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4F1519]"
            >
              <RotateCw className="h-3.5 w-3.5" />
              Reload View
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
