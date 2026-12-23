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

  componentDidCatch(error: Error) {
    console.error('UI ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen flex flex-col items-center justify-center bg-[#F6F7F5] px-6 text-center"
        >
          <div className="max-w-sm bg-white p-8 rounded-3xl border border-[#E3E7E4]">
            <h1 className="font-heading text-xl font-bold text-[#131B16]">
              حدث خطأ غير متوقع
            </h1>
            <p className="text-sm text-[#5A655F] mt-2 leading-relaxed">
              نعتذر عن هذا الخلل المؤقت. يمكنك إعادة تحميل الصفحة للمتابعة.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 px-6 h-11 rounded-2xl bg-[#006B38] text-white text-sm font-bold hover:bg-[#004F29] transition-colors"
            >
              إعادة تحميل التطبيق
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
