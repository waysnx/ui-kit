import type { PDFViewerProps } from '../../types';

/** Display a PDF using the browser's PDF viewer. Browser support controls available options. */
export function PDFViewer({ src, initialPage = 1, showToolbar = true, showThumbnails = false,
  height = 500, className = '' }: PDFViewerProps) {
  let safeSource = '';
  try {
    const url = new URL(src, 'https://local.invalid/');
    if (src.trim() && ['https:', 'http:', 'blob:'].includes(url.protocol)) safeSource = src;
  } catch { /* Invalid sources are not embedded. */ }
  const page = Number.isFinite(initialPage) ? Math.max(1, Math.floor(initialPage)) : 1;
  const base = safeSource.split('#')[0];
  const preview = base ? `${base}#page=${page}&toolbar=${showToolbar ? 1 : 0}&navpanes=${showThumbnails ? 1 : 0}` : '';
  return (
    <div className={`wx-adv-pdf-viewer ${className}`} style={{ height }} role="region" aria-label="PDF Viewer">
      {preview ? <>
        <object data={preview} type="application/pdf" aria-label="PDF document" style={{ width: '100%', flex: 1, minHeight: 0 }}>
          <p>PDF preview is unavailable in this browser.</p>
        </object>
        <a href={safeSource} target="_blank" rel="noopener noreferrer">Open PDF in a new tab</a>
      </> : <p role="alert">A valid PDF source is required.</p>}
    </div>
  );
}
