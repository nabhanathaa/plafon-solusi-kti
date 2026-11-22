import { Component, type ReactNode } from "react";

export class ErrorBoundary extends Component<{ children: ReactNode }, { galat: Error | null }> {
  state = { galat: null as Error | null };
  static getDerivedStateFromError(galat: Error) {
    return { galat };
  }
  render() {
    if (!this.state.galat) return this.props.children;
    return (
      <div role="alert" className="mx-auto max-w-md p-8 text-[14px] text-white/80">
        <p className="font-semibold text-white">Terjadi kesalahan pada aplikasi.</p>
        <p className="mt-2 break-words text-white/60">{this.state.galat.message}</p>
        <button type="button" onClick={() => location.reload()} className="mt-4 rounded-lg border border-white/20 px-3 py-1.5 text-white">
          Muat ulang
        </button>
      </div>
    );
  }
}
