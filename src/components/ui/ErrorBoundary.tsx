import { Component, type ReactNode } from "react";

/** Shows a plain message instead of a blank page if something on screen crashes. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="grid min-h-dvh place-items-center px-5 text-center">
        <div>
          <h1 className="font-serif text-[30px]">Something went wrong</h1>
          <p className="mt-2 text-muted">Your saved reports are safe. Reload the page to carry on.</p>
          <button onClick={() => window.location.reload()} className="mt-5 rounded-full bg-pen px-5 py-2.5 text-sm font-medium text-white">Reload</button>
        </div>
      </div>
    );
  }
}
