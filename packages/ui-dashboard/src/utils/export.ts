import type { ExportConfig } from '../types';

type Exporters = NonNullable<ExportConfig['exporters']>;
type Row = Record<string, unknown>;

export async function exportDashboardAsPNG(element: HTMLElement, fileName = 'dashboard.png', exporter?: Exporters['png']): Promise<void> {
  if (!exporter) throw new Error('PNG export requires a configured exporter.');
  await exporter(element, fileName);
}

export async function exportDashboardAsPDF(element: HTMLElement, fileName = 'dashboard.pdf', exporter?: Exporters['pdf']): Promise<void> {
  if (!exporter) throw new Error('PDF export requires a configured exporter.');
  await exporter(element, fileName);
}

function csvCell(value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') return String(value);
  const text = value instanceof Date ? value.toISOString() : typeof value === 'string' ? value : JSON.stringify(value);
  if (text === undefined) return '';
  // Prevent spreadsheet programs from interpreting untrusted text as a formula.
  const safe = /^[\s]*[=+\-@]|^[\t\r\n]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Serialize rows using the union of their own columns, in first-seen order. */
export function serializeDashboardCSV(data: Row[]): string {
  if (!Array.isArray(data) || !data.length || data.some(row => !row || typeof row !== 'object' || Array.isArray(row))) {
    throw new Error('CSV export requires an array of objects.');
  }
  const headers = [...new Set(data.flatMap(row => Object.keys(row)))];
  if (!headers.length) throw new Error('CSV export requires data with columns.');
  return [headers.map(csvCell).join(','), ...data.map(row =>
    headers.map(header => csvCell(Object.prototype.hasOwnProperty.call(row, header) ? row[header] : undefined)).join(',')
  )].join('\r\n');
}

export function exportDataAsCSV(data: Row[], fileName = 'data.csv'): void {
  const content = serializeDashboardCSV(data);
  if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') {
    throw new Error('File downloads are unavailable in this environment.');
  }
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  try {
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();
    // Give browsers time to begin the download before releasing the URL.
    const revoke = URL.revokeObjectURL.bind(URL);
    setTimeout(() => revoke(url), 1000);
  }
}

export async function exportDataAsExcel(data: Row[], fileName = 'data.xlsx', exporter?: Exporters['excel']): Promise<void> {
  if (!exporter) throw new Error('Excel export requires a configured exporter.');
  if (!Array.isArray(data) || !data.length) throw new Error('Excel export requires data.');
  await exporter(data, fileName);
}

export function printDashboard(element: HTMLElement): void {
  const printWindow = window.open('', '_blank');
  if (!printWindow) throw new Error('Failed to open print window.');
  printWindow.document.body.appendChild(printWindow.document.importNode(element, true));
  printWindow.document.close();
  printWindow.print();
}

export async function exportDashboard(element: HTMLElement, config: ExportConfig): Promise<void> {
  const name = config.fileName || `dashboard-${config.includeTimestamp ? new Date().toISOString().replace(/:/g, '-') : 'export'}`;
  const formats = config.formats ?? ['png'];
  const filename = (extension: string) => name.toLowerCase().endsWith(`.${extension}`) ? name : `${name}.${extension}`;
  for (const format of formats) {
    switch (format) {
      case 'png': await exportDashboardAsPNG(element, filename('png'), config.exporters?.png); break;
      case 'pdf': await exportDashboardAsPDF(element, filename('pdf'), config.exporters?.pdf); break;
      case 'csv': exportDataAsCSV(config.data ?? [], filename('csv')); break;
      case 'excel': await exportDataAsExcel(config.data ?? [], filename('xlsx'), config.exporters?.excel); break;
      case 'print': printDashboard(element); break;
      default: throw new Error(`Unsupported export format: ${format}`);
    }
  }
}
