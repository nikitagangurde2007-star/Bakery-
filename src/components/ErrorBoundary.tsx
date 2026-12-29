import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
  isQuota: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
    isQuota: false,
  };

  static getDerivedStateFromError(error: Error): State {
    const raw = error.message || 'An unexpected error occurred.';
    let parsedMessage = raw;
    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
      if (parsed && parsed.error) {
        parsedMessage = `${parsed.error}${parsed.path ? ` (${parsed.operationType} on ${parsed.path})` : ''}`;
      }
    } catch {
      parsedMessage = raw;
    }
    const isQuota = parsedMessage.toLowerCase().includes('quota exceeded');
    return {
      hasError: true,
      message: parsedMessage,
      isQuota,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application boundary caught error:', error, info);
  }

  handleReload = (): void => {
    this.setState({ hasError: false, message: '', isQuota: false });
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FBF6F3] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#FFFDFB] border border-[#E8D8D0] rounded-xl p-8">
            <h1 className="font-display text-2xl font-semibold text-[#3B2621] mb-3">
              Something went wrong
            </h1>
            <p className="text-sm text-[#6E544C] leading-relaxed mb-4">
              {this.state.isQuota
                ? 'Your daily database quota has been reached. Quota resets daily at midnight Pacific time.'
                : 'We could not complete your last request safely. You can reload the workspace to continue.'}
            </p>
            <div className="bg-[#F5EBE5] border border-[#E8D8D0] rounded-lg p-3 mb-6">
              <p className="font-mono text-xs text-[#3B2621] break-words">{this.state.message}</p>
            </div>
            <button
              type="button"
              onClick={this.handleReload}
              className="px-5 py-2.5 text-sm font-medium text-[#FFFDFB] bg-[#A6523A] rounded-lg hover:bg-[#8E432E] transition-colors cursor-pointer whitespace-nowrap"
            >
              Reload application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
