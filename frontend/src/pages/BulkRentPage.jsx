import { Download, Upload } from 'lucide-react';
import { useState } from 'react';
import { apiRequest, downloadRentCsv } from '../api/client.js';
import { RentStatusBadge, formatCurrency } from '../components/StatusBadges.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const SAMPLE_BATCH = `A-103, 20000
A-104, 15000
B-203, 26000
Z-999, 12000`;

export function BulkRentPage() {
  const { refreshAlertCount } = useAuth();
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [rawText, setRawText] = useState(SAMPLE_BATCH);
  const [report, setReport] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  function parseLines(text) {
    const entries = [];
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    for (const line of lines) {
      // Skip optional CSV header row
      if (/^unit/i.test(line) && /amount/i.test(line)) continue;
      const parts = line.split(/[,;\t]+/).map((p) => p.trim());
      if (parts.length < 2) {
        throw new Error(`Invalid row "${line}". Expected format: unitNumber, amount`);
      }
      const amount = Number(parts[1]);
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error(`Invalid amount in row "${line}".`);
      }
      entries.push({ unitIdentifier: parts[0], amount });
    }
    if (entries.length === 0) {
      throw new Error('Enter at least one unit and amount row.');
    }
    return entries;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const entries = parseLines(rawText);
      const data = await apiRequest('/api/rent/bulk', {
        method: 'POST',
        body: { month, entries },
      });
      setReport(data);
      await refreshAlertCount();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleCsvFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawText(reader.result.trim());
      }
    };
    reader.readAsText(file);
  }

  async function handleExport() {
    setExporting(true);
    setError('');
    try {
      await downloadRentCsv(month);
    } catch (err) {
      setError(err.message);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Bulk Rent & CSV Export</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Record payments for multiple units in one batch or download the current rent roll.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={exporting}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-white border border-slate-300 hover:bg-slate-50 text-slate-800"
        >
          <Download className="w-4 h-4" />
          {exporting ? 'Exporting...' : `Export rent roll CSV (${month})`}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Billing month
            </label>
            <input
              type="month"
              required
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="w-full sm:w-56 px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
            />
          </div>
          <div className="flex sm:justify-end">
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer">
              <Upload className="w-4 h-4" />
              Load from CSV file
              <input type="file" accept=".csv,.txt" onChange={handleCsvFile} className="hidden" />
            </label>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Unit payments (one per line: <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">unitNumber, amount</code>)
          </label>
          <textarea
            rows={6}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-600"
            placeholder="A-101, 18000"
          />
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setRawText(SAMPLE_BATCH)}
            className="text-xs font-medium text-indigo-700 hover:underline"
          >
            Reset sample batch (includes matched, underpaid, overpaid, unmatched)
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-700 hover:bg-indigo-800 text-white disabled:opacity-60"
          >
            {submitting ? 'Processing...' : 'Record bulk payments'}
          </button>
        </div>
      </form>

      {report && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900">
              Bulk import report ({report.month})
            </h2>
            <div className="flex flex-wrap gap-2 text-xs font-medium tabular-nums">
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                Matched: {report.summary.matched}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                Underpaid: {report.summary.underpaid}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-violet-50 text-violet-800 border border-violet-200">
                Overpaid: {report.summary.overpaid}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                Unmatched: {report.summary.unmatched}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Unit Identifier</th>
                  <th className="py-2.5 px-4">Tenant</th>
                  <th className="py-2.5 px-4 text-right">Monthly Rent</th>
                  <th className="py-2.5 px-4 text-right">Amount Received</th>
                  <th className="py-2.5 px-4">Classification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.rows.map((row, idx) => (
                  <tr key={`${row.unitIdentifier}-${idx}`}>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{row.unitIdentifier}</td>
                    <td className="py-2.5 px-4 text-slate-600">{row.tenantName || '—'}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-slate-700">
                      {row.monthlyRent ? formatCurrency(row.monthlyRent) : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-right font-semibold tabular-nums text-slate-900">
                      {formatCurrency(row.amountReceived)}
                    </td>
                    <td className="py-2.5 px-4">
                      <RentStatusBadge status={row.classification} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
