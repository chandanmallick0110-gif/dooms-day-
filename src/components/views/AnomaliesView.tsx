import React, { useMemo, useState } from 'react';
import { Check, Eye, Plus, Search, X } from 'lucide-react';
import type {
  AnomalyEvent,
  AnomalyFormInput,
  AnomalySeverity,
  AnomalyStatus,
  Universe,
} from '../../types/multiverse';
import { filterAnomalies, validateAnomalyInput } from '../../utils/multiverseMath';
import { AnomalyStatusText, SeverityText } from '../ui/StatusText';

interface AnomaliesViewProps {
  anomalies: AnomalyEvent[];
  universes: Universe[];
  onUpdateStatus: (id: string, status: AnomalyStatus) => void;
  onAddAnomaly: (input: AnomalyFormInput) => void;
}

const SEVERITY_OPTIONS: Array<AnomalySeverity | 'All'> = [
  'All',
  'Severe',
  'High',
  'Moderate',
  'Low',
];

const STATUS_OPTIONS: Array<AnomalyStatus | 'All'> = [
  'All',
  'Open',
  'Acknowledged',
  'Resolved',
];

const INITIAL_FORM: AnomalyFormInput = {
  title: '',
  universeId: 'u-419',
  severity: 'High',
  category: 'Spatial Overlap',
  displacementKm: '',
  description: '',
};

function formatUtcTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toISOString().slice(11, 16) + ' UTC';
}

export const AnomaliesView: React.FC<AnomaliesViewProps> = ({
  anomalies,
  universes,
  onUpdateStatus,
  onAddAnomaly,
}) => {
  const [query, setQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<AnomalySeverity | 'All'>('All');
  const [statusFilter, setStatusFilter] = useState<AnomalyStatus | 'All'>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<AnomalyFormInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof AnomalyFormInput, string>>>({});

  const filtered = useMemo(
    () => filterAnomalies(anomalies, query, severityFilter, statusFilter),
    [anomalies, query, severityFilter, statusFilter]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateAnomalyInput(form);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    onAddAnomaly(form);
    setForm(INITIAL_FORM);
    setErrors({});
    setModalOpen(false);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
            Anomaly Feed
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Track, acknowledge, and resolve multiverse fractures. Log new field observations directly to the local ledger.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setErrors({});
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded bg-emerald-600 text-white hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Log Anomaly
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div className="relative w-full lg:w-80">
          <label htmlFor="anomaly-search" className="sr-only">
            Search anomalies
          </label>
          <Search
            className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="anomaly-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by title, code, or category..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded border border-white/12 bg-[#0a0e14] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="filter-severity" className="text-xs text-slate-400">
              Severity
            </label>
            <select
              id="filter-severity"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as AnomalySeverity | 'All')}
              className="px-3 py-1.5 text-xs rounded border border-white/12 bg-[#0a0e14] text-slate-100 focus:outline-none focus:border-emerald-500"
            >
              {SEVERITY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 p-1 rounded bg-[#0a0e14] border border-white/10">
            {STATUS_OPTIONS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === st
                    ? 'bg-white/12 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results Table */}
      {filtered.length === 0 ? (
        <div className="py-14 text-center border border-white/10 rounded-lg bg-[#0a0e14]/60">
          <p className="text-sm text-slate-300">No anomaly records match the active filters.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSeverityFilter('All');
              setStatusFilter('All');
            }}
            className="mt-4 px-4 py-2 text-xs font-medium rounded border border-white/14 text-slate-200 hover:bg-white/5 transition-colors"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto border border-white/10 rounded-lg bg-[#0a0e14]/60">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-xs text-slate-400">
                <th className="py-3 px-4 font-medium">Anomaly</th>
                <th className="py-3 px-4 font-medium">Reality</th>
                <th className="py-3 px-4 font-medium">Severity</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Displacement</th>
                <th className="py-3 px-4 font-medium text-right">Detected</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8 text-sm">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-white/[0.03] transition-colors align-top">
                  <td className="py-3.5 px-4 max-w-md">
                    <p className="font-medium text-white">{item.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                      {item.category} · {item.description}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                    {item.universeCode}
                    <div className="font-sans text-slate-500 mt-0.5">{item.sector}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <SeverityText severity={item.severity} />
                  </td>
                  <td className="py-3.5 px-4">
                    <AnomalyStatusText status={item.status} />
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-200 text-right tabular-nums whitespace-nowrap">
                    {item.displacementKm} km
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-400 text-right tabular-nums whitespace-nowrap">
                    {formatUtcTime(item.detectedAt)}
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {item.status === 'Open' && (
                        <button
                          type="button"
                          onClick={() => onUpdateStatus(item.id, 'Acknowledged')}
                          aria-label={`Acknowledge ${item.title}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded border border-white/12 text-slate-200 hover:bg-white/10 transition-colors"
                        >
                          <Eye className="w-3 h-3" aria-hidden="true" />
                          Acknowledge
                        </button>
                      )}
                      {item.status !== 'Resolved' && (
                        <button
                          type="button"
                          onClick={() => onUpdateStatus(item.id, 'Resolved')}
                          aria-label={`Resolve ${item.title}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/15 transition-colors"
                        >
                          <Check className="w-3 h-3" aria-hidden="true" />
                          Resolve
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Log Field Anomaly Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
          role="dialog"
          aria-modal="true"
          aria-labelledby="log-anomaly-title"
        >
          <div className="w-full max-w-lg rounded-lg border border-white/14 bg-[#0a0e14] p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 id="log-anomaly-title" className="font-display text-xl font-semibold text-white">
                Log Field Anomaly
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close log anomaly dialog"
                className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="an-title" className="block text-xs text-slate-300 mb-1.5">
                  Event Title
                </label>
                <input
                  id="an-title"
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Phase tear along orbital ring 4"
                  className="w-full px-3 py-2 text-sm rounded border border-white/14 bg-[#06080b] text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                />
                {errors.title && (
                  <p role="alert" className="mt-1 text-xs text-rose-400">
                    {errors.title}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="an-universe" className="block text-xs text-slate-300 mb-1.5">
                    Target Universe
                  </label>
                  <select
                    id="an-universe"
                    value={form.universeId}
                    onChange={(e) => setForm({ ...form, universeId: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded border border-white/14 bg-[#06080b] text-white focus:outline-none focus:border-emerald-500"
                  >
                    {universes.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.code} — {u.name}
                      </option>
                    ))}
                  </select>
                  {errors.universeId && (
                    <p role="alert" className="mt-1 text-xs text-rose-400">
                      {errors.universeId}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="an-severity" className="block text-xs text-slate-300 mb-1.5">
                    Severity
                  </label>
                  <select
                    id="an-severity"
                    value={form.severity}
                    onChange={(e) =>
                      setForm({ ...form, severity: e.target.value as AnomalySeverity })
                    }
                    className="w-full px-3 py-2 text-sm rounded border border-white/14 bg-[#06080b] text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Low">Low</option>
                    <option value="Moderate">Moderate</option>
                    <option value="High">High</option>
                    <option value="Severe">Severe</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="an-category" className="block text-xs text-slate-300 mb-1.5">
                    Category
                  </label>
                  <input
                    id="an-category"
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="Spatial Overlap"
                    className="w-full px-3 py-2 text-sm rounded border border-white/14 bg-[#06080b] text-white focus:outline-none focus:border-emerald-500"
                  />
                  {errors.category && (
                    <p role="alert" className="mt-1 text-xs text-rose-400">
                      {errors.category}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="an-displacement" className="block text-xs text-slate-300 mb-1.5">
                    Displacement (km)
                  </label>
                  <input
                    id="an-displacement"
                    type="number"
                    min={1}
                    max={50000}
                    value={form.displacementKm}
                    onChange={(e) => setForm({ ...form, displacementKm: e.target.value })}
                    placeholder="180"
                    className="w-full px-3 py-2 text-sm rounded border border-white/14 bg-[#06080b] text-white focus:outline-none focus:border-emerald-500 tabular-nums"
                  />
                  {errors.displacementKm && (
                    <p role="alert" className="mt-1 text-xs text-rose-400">
                      {errors.displacementKm}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="an-desc" className="block text-xs text-slate-300 mb-1.5">
                  Field Observation
                </label>
                <textarea
                  id="an-desc"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe measured interference, duration, or affected systems."
                  className="w-full px-3 py-2 text-sm rounded border border-white/14 bg-[#06080b] text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 resize-none"
                />
                {errors.description && (
                  <p role="alert" className="mt-1 text-xs text-rose-400">
                    {errors.description}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium rounded border border-white/12 text-slate-300 hover:bg-white/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded bg-emerald-600 text-white hover:bg-emerald-500 transition-colors"
                >
                  Submit Anomaly
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
