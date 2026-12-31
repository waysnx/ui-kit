import React from 'react';
import { useRegistry } from '../registry/RegistryProvider';
import type { LiveComponentRendererProps } from '../types';

class ComponentErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback?: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? <div role="alert">Component could not be rendered.</div>;
    }
    return this.props.children;
  }
}

export const LiveComponentRenderer: React.FC<LiveComponentRendererProps> = ({
  packageName,
  exportName,
  props = {},
  fallback = null,
  errorBoundary = true,
}) => {
  const registry = useRegistry();
  if (!registry.has(packageName, exportName) && fallback != null) {
    return <>{fallback}</>;
  }

  const Component = registry.resolve(packageName, exportName);
  const content = registry.has(packageName, exportName)
    ? <Component {...props} />
    : <Component {...props} packageName={packageName} exportName={exportName} componentName={exportName} />;
  return errorBoundary ? (
    <ComponentErrorBoundary key={JSON.stringify([packageName, exportName])} fallback={fallback}>
      {content}
    </ComponentErrorBoundary>
  ) : content;
};
