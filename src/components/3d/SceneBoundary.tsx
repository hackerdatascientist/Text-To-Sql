import { Component, type ErrorInfo, type ReactNode } from 'react';
import { SceneFallback } from './SceneFallback';

type SceneBoundaryProps = {
  children: ReactNode;
  fallbackLabel?: string;
};

type SceneBoundaryState = { failed: boolean };

export class SceneBoundary extends Component<SceneBoundaryProps, SceneBoundaryState> {
  state: SceneBoundaryState = { failed: false };

  static getDerivedStateFromError(): SceneBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.warn('3D scene failed to render, showing fallback.', error, info);
    }
  }

  render() {
    if (this.state.failed) {
      return <SceneFallback label={this.props.fallbackLabel ?? 'Interactive preview unavailable'} />;
    }
    return this.props.children;
  }
}
