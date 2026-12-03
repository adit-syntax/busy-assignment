import { Download, Upload } from 'lucide-react';
import { useState } from 'react';
import { apiRequest, downloadRentCsv } from '../api/client.js';
import { PageHeader } from '../components/PageHeader.jsx';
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
      <PageHeader
        title="Bulk rent"
        description="Record a batch of payments or export the rent roll."
        actions={
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="btn-secondary"
          >
            <Download className="h-4 w-4" />
            {exporting ? 'Exporting...' : `Export CSV (${month})`}
          </button>
        }
      />

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="card p-5 space-y-4">
        <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="billing-month" className="label">
              Billing month
            </label>
            <input
              id="billing-month"
              type="month"
              required
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="input tabular-nums sm:w-56"
            />
          </div>
          <div className="flex sm:justify-end">
            <label className="btn-secondary cursor-pointer">
              <Upload className="h-4 w-4" />
              Load from CSV
              <input type="file" accept=".csv,.txt" onChange={handleCsvFile} className="hidden" />
            </label>
          </div>
        </div>

        <div>
          <label htmlFor="bulk-payments" className="label">
            Unit payments (one per line:{' '}
            <code className="rounded bg-cream-100 px-1 py-0.5 text-xs">unitNumber, amount</code>)
          </label>
          <textarea
            id="bulk-payments"
            rows={6}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            className="input font-mono tabular-nums"
            placeholder="A-101, 18000"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setRawText(SAMPLE_BATCH)}
            className="text-xs font-medium text-brand-700 hover:underline"
          >
            Reset sample batch
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Processing...' : 'Record bulk payments'}
          </button>
        </div>
      </form>

      {report && (
        <div className="card overflow-hidden">
          <div className="card-header">
            <h2 className="text-base font-semibold text-ink">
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
              <span className="rounded-full border border-brand-900/10 bg-cream-100 px-2.5 py-1 text-ink/70">
                Unmatched: {report.summary.unmatched}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="table-head border-b border-brand-900/10">
                  <th className="px-4 py-2.5">Unit</th>
                  <th className="px-4 py-2.5">Tenant</th>
                  <th className="px-4 py-2.5 text-right">Monthly rent</th>
                  <th className="px-4 py-2.5 text-right">Received</th>
                  <th className="px-4 py-2.5">Classification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-900/5">
                {report.rows.map((row, idx) => (
                  <tr key={`${row.unitIdentifier}-${idx}`}>
                    <td className="px-4 py-2.5 font-medium text-ink">{row.unitIdentifier}</td>
                    <td className="px-4 py-2.5 text-ink/60">{row.tenantName || '-'}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-ink/70">
                      {row.monthlyRent ? formatCurrency(row.monthlyRent) : '-'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-ink">
                      {formatCurrency(row.amountReceived)}
                    </td>
                    <td className="px-4 py-2.5">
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
