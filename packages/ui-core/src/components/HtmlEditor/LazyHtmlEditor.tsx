import React, { lazy, Suspense, useState } from 'react';
import type { HtmlEditorProps } from './HtmlEditor';

const loadEditor = () => import('./HtmlEditor').then(module => ({ default: module.HtmlEditor }));
type LazyEditor = React.LazyExoticComponent<typeof import('./HtmlEditor').HtmlEditor>;
let initialEditor: LazyEditor | undefined;
const getInitialEditor = () => initialEditor ??= lazy(loadEditor);

class EditorLoadBoundary extends React.Component<
  { children: React.ReactNode; onRetry: () => void }, { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) {
      return <div role="alert">The editor could not be loaded. <button type="button" onClick={this.props.onRetry}>Retry</button></div>;
    }
    return this.props.children;
  }
}

/** Load the editor when first rendered, keeping the public component API stable. */
export function HtmlEditor(props: HtmlEditorProps) {
  const [attempt, setAttempt] = useState<{ id: number; Editor: LazyEditor }>(
    () => ({ id: 0, Editor: getInitialEditor() })
  );
  const retry = () => setAttempt(previous => ({ id: previous.id + 1, Editor: lazy(loadEditor) }));
  const Editor = attempt.Editor;
  return (
    <EditorLoadBoundary key={attempt.id} onRetry={retry}>
      <Suspense fallback={<div role="status">Loading editor…</div>}>
        <Editor {...props} />
      </Suspense>
    </EditorLoadBoundary>
  );
}
