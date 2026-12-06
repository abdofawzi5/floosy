import { Component, type ReactNode } from 'react';
import { reloadOnStaleChunk } from '../../services/staleChunkReload';

interface Props {
  children: ReactNode;
  fallback: (retry: () => void) => ReactNode;
}

/** Shows `fallback` when the page throws. Key it by route so a new route starts clean.
 * A missing chunk (stale tab after a deploy) reloads the page once; React.lazy caches the failure, so Retry alone cannot fix it. */
export class PageBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    reloadOnStaleChunk(error, { storage: sessionStorage, now: Date.now, reload: () => location.reload() });
  }

  render() {
    return this.state.failed ? this.props.fallback(() => this.setState({ failed: false })) : this.props.children;
  }
}
