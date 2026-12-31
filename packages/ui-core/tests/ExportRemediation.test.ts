import { afterEach, expect, it, vi } from 'vitest';
import { exportDashboard, exportDashboardAsPNG, exportDataAsCSV } from '../../ui-dashboard/src/utils/export';
import { ExportEngine } from '../../ui-visualization/src/engines/ExportEngine';

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it('rejects unavailable exports and delegates configured exporters', async () => {
  const element = document.createElement('div');
  await expect(exportDashboardAsPNG(element)).rejects.toThrow('configured exporter');
  const pdf = vi.fn().mockResolvedValue(undefined);
  await exportDashboard(element, { formats: ['pdf'], fileName: 'report', exporters: { pdf } });
  expect(pdf).toHaveBeenCalledWith(element, 'report.pdf');
  await expect(new ExportEngine().export(null, [], [], { format: 'pdf' })).rejects.toThrow('unavailable');
});

it('escapes CSV headers, quotes, newlines and spreadsheet formulas', async () => {
  const create = vi.fn(() => 'blob:test');
  const revoke = vi.fn();
  class TestURL extends URL {
    static createObjectURL = create;
    static revokeObjectURL = revoke;
  }
  vi.stubGlobal('URL', TestURL);
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  exportDataAsCSV([{ 'name, label': 'a"b\nc', value: '=1+1', count: -2 }]);
  const blob = create.mock.calls[0] as unknown as [Blob];
  const content = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob[0]);
  });
  expect(content).toBe('"name, label","value","count"\r\n"a""b\nc","\'=1+1",-2');
});

it('rejects empty CSV data', () => {
  expect(() => exportDataAsCSV([])).toThrow('non-empty');
});
