import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback: (retry: () => void) => ReactNode;
}

/** Shows `fallback` when the page throws. Key it by route so a new route starts clean.
 * shortcut: React.lazy caches a failed chunk load, so Retry re-renders but cannot re-fetch that chunk; reload if this shows up. */
export class PageBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback(() => this.setState({ failed: false })) : this.props.children;
  }
}
