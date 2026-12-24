import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Search,
  ShieldPlus,
  X,
} from 'lucide-react';
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { RealityStatus, Universe } from '../../types/multiverse';
import { MultiverseCanvas } from '../three/MultiverseCanvas';
import { RealityStatusText } from '../ui/StatusText';

interface AtlasViewProps {
  universes: Universe[];
  selectedUniverseId: string | null;
  onSelectUniverse: (id: string | null) => void;
  onStabilizeUniverse: (id: string) => void;
  lockdownActive: boolean;
}

const STATUS_FILTERS: Array<RealityStatus | 'All'> = [
  'All',
  'Colliding',
  'Critical',
  'Elevated',
  'Stable',
];

export const AtlasView: React.FC<AtlasViewProps> = ({
  universes,
  selectedUniverseId,
  onSelectUniverse,
  onStabilizeUniverse,
  lockdownActive,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<RealityStatus | 'All'>('All');
  const [cameraPreset, setCameraPreset] = useState<'overview' | 'core' | 'top'>('overview');
  const [showArcs, setShowArcs] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);

  const filteredUniverses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return universes.filter((u) => {
      if (statusFilter !== 'All' && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.code.toLowerCase().includes(q) ||
        u.name.toLowerCase().includes(q) ||
        u.sector.toLowerCase().includes(q) ||
        u.anchorEntity.toLowerCase().includes(q)
      );
    });
  }, [universes, query, statusFilter]);

  const selectedUniverse = useMemo(
    () => universes.find((u) => u.id === selectedUniverseId) ?? null,
    [universes, selectedUniverseId]
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
            Universe Atlas
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Interactive spatial projection of all twelve monitored realities. Select any orbital node or catalog entry to inspect details.
          </p>
        </div>
        <div className="text-xs font-mono text-slate-400 tabular-nums">
          Showing {filteredUniverses.length} of {universes.length} realities
        </div>
      </div>

      {/* Full-Width 3D Viewport with Collapsible Bottom Dock */}
      <section
        aria-label="3D Multiverse Map"
        className="relative w-full h-[460px] lg:h-[520px] rounded-lg overflow-hidden border border-white/10 bg-[#06080b]"
      >
        <MultiverseCanvas
          universes={universes}
          selectedUniverseId={selectedUniverseId}
          onSelectUniverse={(id) => onSelectUniverse(id)}
          lockdownActive={lockdownActive}
          cameraPreset={cameraPreset}
          showArcs={showArcs}
        />

        {/* Minimal corner label */}
        <div className="pointer-events-none absolute top-4 left-4 px-3 py-1.5 rounded bg-[#0a0e14]/90 border border-white/10 text-xs text-slate-300">
          3D Orbital Projection · Drag to orbit, scroll to zoom
        </div>

        {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[min(92%,680px)] flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockOpen((prev) => !prev)}
            className={`relative z-10 inline-flex items-center gap-1.5 px-3 py-1 rounded-t border border-white/12 bg-[#0a0e14]/95 text-xs text-slate-300 hover:text-white transition-colors whitespace-nowrap ${
              dockOpen ? 'border-b-0 -mb-[1px]' : 'rounded-b'
            }`}
            aria-expanded={dockOpen}
          >
            {dockOpen ? (
              <>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                Hide Controls
              </>
            ) : (
              <>
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                Show Controls
              </>
            )}
          </button>

          {dockOpen && (
            <div className="w-full px-4 py-2.5 rounded border border-white/12 bg-[#0a0e14]/95 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1" role="group" aria-label="Atlas camera views">
                {(['overview', 'core', 'top'] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCameraPreset(preset)}
                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors capitalize whitespace-nowrap shrink-0 ${
                      cameraPreset === preset
                        ? 'bg-emerald-600/25 text-emerald-300 border border-emerald-500/45'
                        : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowArcs((prev) => !prev)}
                  className={`px-3 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                    showArcs
                      ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                      : 'border-white/12 text-slate-400 hover:text-white'
                  }`}
                >
                  {showArcs ? 'Incursion Arcs: On' : 'Incursion Arcs: Off'}
                </button>
                {selectedUniverse && (
                  <button
                    type="button"
                    onClick={() => onSelectUniverse(null)}
                    className="px-3 py-1.5 text-xs font-medium rounded border border-white/12 text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    Clear Selection
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Catalog Filter Bar + List + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className={selectedUniverse ? 'lg:col-span-7 space-y-4' : 'lg:col-span-12 space-y-4'}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div className="relative w-full sm:w-72">
              <label htmlFor="atlas-search" className="sr-only">
                Search universes
              </label>
              <Search
                className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="atlas-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search code, name, or sector..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded border border-white/12 bg-[#0a0e14] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 rounded bg-[#0a0e14] border border-white/10">
              {STATUS_FILTERS.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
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

          {filteredUniverses.length === 0 ? (
            <div className="py-12 text-center border border-white/10 rounded bg-[#0a0e14]/60">
              <p className="text-sm text-slate-300">No realities match your filter criteria.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setStatusFilter('All');
                }}
                className="mt-3 px-4 py-2 text-xs font-medium rounded bg-emerald-600 text-white hover:bg-emerald-500 transition-colors"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto border border-white/10 rounded bg-[#0a0e14]/60">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-slate-400">
                    <th className="py-3 px-4 font-medium">Designation</th>
                    <th className="py-3 px-4 font-medium">Sector</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Stability</th>
                    <th className="py-3 px-4 font-medium text-right">Drift</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8 text-sm">
                  {filteredUniverses.map((u) => {
                    const isSelected = u.id === selectedUniverseId;
                    return (
                      <tr
                        key={u.id}
                        className={`transition-colors ${
                          isSelected ? 'bg-emerald-500/10' : 'hover:bg-white/[0.03]'
                        }`}
                      >
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => onSelectUniverse(u.id)}
                            className="text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400 rounded"
                          >
                            <span className="font-mono text-xs text-slate-400 mr-2 tabular-nums">
                              {u.code}
                            </span>
                            <span className="font-medium text-white">{u.name}</span>
                          </button>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-400 whitespace-nowrap">
                          {u.sector}
                        </td>
                        <td className="py-3 px-4">
                          <RealityStatusText status={u.status} />
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-100 text-right tabular-nums">
                          {u.stability}%
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-400 text-right tabular-nums whitespace-nowrap">
                          {u.temporalDriftHours > 0 ? '+' : ''}
                          {u.temporalDriftHours.toFixed(1)}h
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Selected Universe Inspector */}
        {selectedUniverse && (
          <aside
            aria-label={`Details for ${selectedUniverse.name}`}
            className="lg:col-span-5 border border-white/12 rounded-lg bg-[#0a0e14] p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="font-mono text-xs text-slate-400 tabular-nums">
                  {selectedUniverse.code} · {selectedUniverse.sector}
                </p>
                <h2 className="font-display text-2xl font-semibold text-white mt-0.5">
                  {selectedUniverse.name}
                </h2>
                <div className="mt-2">
                  <RealityStatusText status={selectedUniverse.status} />
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectUniverse(null)}
                aria-label={`Close inspector for ${selectedUniverse.name}`}
                className="p-2 rounded text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-400">Stability Index</p>
                <p className="font-mono text-xl font-semibold text-white tabular-nums mt-0.5">
                  {selectedUniverse.stability}%
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Entropy Rate</p>
                <p className="font-mono text-xl font-semibold text-white tabular-nums mt-0.5">
                  {selectedUniverse.entropyRate.toFixed(1)} / 10
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Anchor Entity</p>
                <p className="text-slate-100 mt-0.5">{selectedUniverse.anchorEntity}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Population</p>
                <p className="font-mono text-slate-100 tabular-nums mt-0.5">
                  {selectedUniverse.populationBillions.toFixed(1)}B
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-slate-400">Recent Stability Trend</p>
              <div className="h-[140px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={selectedUniverse.stabilityHistory}
                    margin={{ top: 6, right: 6, left: -24, bottom: 0 }}
                  >
                    <XAxis
                      dataKey="cycle"
                      tick={{ fill: '#94a3b8', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fill: '#94a3b8', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#06080b',
                        border: '1px solid rgba(255,255,255,0.12)',
                        fontSize: '12px',
                        fontFamily: 'JetBrains Mono',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      name="Stability (%)"
                      stroke="#10b981"
                      strokeWidth={2}
                      dot={{ r: 3, fill: '#10b981' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10">
              <p className="text-xs text-slate-400">Divergence Cause</p>
              <p className="text-sm text-slate-200 leading-relaxed">
                {selectedUniverse.divergenceCause}
              </p>
              <p className="text-xs text-slate-400 leading-relaxed pt-1">
                {selectedUniverse.notes}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onStabilizeUniverse(selectedUniverse.id)}
              disabled={selectedUniverse.stability >= 99}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
            >
              <ShieldPlus className="w-4 h-4" aria-hidden="true" />
              {selectedUniverse.stability >= 99 ? 'Anchor Fully Stabilized' : 'Stabilize Anchor (+14%)'}
            </button>
          </aside>
        )}
      </div>
    </div>
  );
};
