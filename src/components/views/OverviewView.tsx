import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Crosshair, Layers, ShieldCheck } from 'lucide-react';
import { CONVERGENCE_TIMELINE_SEED } from '../../data/seedData';
import type {
  AnomalyEvent,
  ContainmentProtocol,
  ThreatLevel,
  Universe,
  ViewId,
} from '../../types/multiverse';
import { MultiverseCanvas } from '../three/MultiverseCanvas';
import { RealityStatusText, SeverityText } from '../ui/StatusText';

interface OverviewViewProps {
  universes: Universe[];
  anomalies: AnomalyEvent[];
  protocols: ContainmentProtocol[];
  lockdownActive: boolean;
  metrics: {
    convergenceIndex: number;
    averageStability: number;
    threatLevel: ThreatLevel;
    estimatedHoursToCollapse: number;
    activeProtocolCount: number;
    collidingCount: number;
  };
  onNavigate: (view: ViewId) => void;
  onSelectUniverse: (id: string) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  universes,
  anomalies,
  protocols,
  lockdownActive,
  metrics,
  onNavigate,
  onSelectUniverse,
}) => {
  const [cameraPreset, setCameraPreset] = useState<'overview' | 'core' | 'top'>('overview');

  const priorityAnomalies = useMemo(
    () =>
      anomalies
        .filter((a) => a.status !== 'Resolved')
        .slice(0, 5),
    [anomalies]
  );

  const collidingUniverses = useMemo(
    () =>
      universes
        .filter((u) => u.status === 'Colliding' || u.status === 'Critical')
        .slice(0, 4),
    [universes]
  );

  const timelineData = useMemo(() => {
    const offset = metrics.convergenceIndex - 72;
    return CONVERGENCE_TIMELINE_SEED.map((pt, idx) => {
      const progress = idx / (CONVERGENCE_TIMELINE_SEED.length - 1);
      return {
        label: pt.label,
        incursionIndex: Math.min(99, Math.max(8, Math.round(pt.incursionIndex + offset * progress))),
        stability: Math.min(98, Math.max(12, Math.round(pt.stability - offset * 0.65 * progress))),
      };
    });
  }, [metrics.convergenceIndex]);

  return (
    <div className="space-y-8">
      {/* Primary Hero Stage: 3D Multiverse Convergence */}
      <section
        aria-label="Live Multiverse Convergence Viewport"
        className="relative w-full rounded-lg overflow-hidden border border-white/10 bg-[#06080b]"
      >
        <div className="relative w-full h-[250px] sm:h-[320px] md:h-[440px]">
          <MultiverseCanvas
            universes={universes}
            selectedUniverseId={null}
            onSelectUniverse={(id) => {
              onSelectUniverse(id);
              onNavigate('atlas');
            }}
            lockdownActive={lockdownActive}
            cameraPreset={cameraPreset}
            compact
          />

          {/* Desktop-only subtle bottom scrim so text never collides with mobile core */}
          <div className="hidden md:block pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#06080b] via-[#06080b]/80 to-transparent" />
        </div>

        <div className="relative md:absolute md:bottom-0 md:inset-x-0 p-5 md:p-6 bg-[#06080b] md:bg-transparent border-t border-white/10 md:border-t-0 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div className="max-w-xl">
            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold text-white tracking-tight text-balance">
              Multiverse Convergence Deck
            </h1>
            <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
              When realities collide, only one system can see the end coming. Drag to orbit or select any universe node to inspect its anchor stability.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex items-center p-1 rounded border border-white/12 bg-[#0a0e14]/95"
              role="group"
              aria-label="Camera angle presets"
            >
              {(['overview', 'core', 'top'] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCameraPreset(preset)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 capitalize ${
                    cameraPreset === preset
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'text-slate-300 hover:text-white border border-transparent'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('atlas')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded bg-emerald-600 text-white hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0"
            >
              Open Full Atlas
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column Metric Strip */}
      <section
        aria-label="Key convergence metrics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-y border-white/10 divide-y sm:divide-y-0 sm:divide-x divide-white/10 bg-[#0a0e14]/70"
      >
        <div className="p-5">
          <p className="text-xs text-slate-400">Convergence Risk Index</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold text-white tabular-nums">
              {metrics.convergenceIndex}
            </span>
            <span className="font-mono text-xs text-slate-400">/ 100</span>
          </div>
          <div className="mt-2">
            <RealityStatusText status={metrics.threatLevel} />
          </div>
        </div>

        <div className="p-5">
          <p className="text-xs text-slate-400">Mean Reality Stability</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold text-white tabular-nums">
              {metrics.averageStability}%
            </span>
            <span className="text-xs text-slate-400">across {universes.length} realities</span>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            {metrics.collidingCount} active collision corridors
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs text-slate-400">Projected Collapse Window</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold text-white tabular-nums">
              {metrics.estimatedHoursToCollapse}
            </span>
            <span className="font-mono text-xs text-slate-400">hours</span>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            {lockdownActive ? 'Lockdown damping engaged' : 'Standard drift model'}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs text-slate-400">Active Containment Protocols</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold text-white tabular-nums">
              {metrics.activeProtocolCount}
            </span>
            <span className="font-mono text-xs text-slate-400">of {protocols.length}</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('protocols')}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors"
          >
            Manage protocols
            <ArrowRight className="w-3 h-3" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Main Analytics + Priority Signals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-7 flex flex-col">
          <div className="flex items-end justify-between gap-4 pb-4 border-b border-white/10">
            <div>
              <h2 className="font-display text-xl font-semibold text-white">
                Incursion Trajectory (16-Hour Window)
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Compares rising collision pressure against aggregate reality stability.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('simulator')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 border border-white/12 rounded hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
            >
              <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
              Run Simulation
            </button>
          </div>

          <div className="mt-5 h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timelineData} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="incursionGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#e11d48" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#e11d48" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="stabilityGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: 'rgba(148,163,184,0.2)' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0a0e14',
                    border: '1px solid rgba(255,255,255,0.14)',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontFamily: 'JetBrains Mono',
                  }}
                  labelStyle={{ color: '#e2e8f0', marginBottom: '4px' }}
                />
                <Area
                  type="monotone"
                  dataKey="stability"
                  name="Mean Stability (%)"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#stabilityGrad)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="incursionIndex"
                  name="Incursion Index"
                  stroke="#e11d48"
                  strokeWidth={2}
                  fill="url(#incursionGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-6 text-xs text-slate-400">
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-0.5 bg-emerald-500 inline-block" aria-hidden="true" />
              Mean Stability (%)
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-0.5 bg-rose-500 inline-block" aria-hidden="true" />
              Incursion Risk Index
            </span>
          </div>
        </section>

        <section className="lg:col-span-5 flex flex-col">
          <div className="flex items-end justify-between gap-4 pb-4 border-b border-white/10">
            <div>
              <h2 className="font-display text-xl font-semibold text-white">
                Priority Realities
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Highest-risk sectors requiring immediate anchor intervention.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('atlas')}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0"
            >
              View all
            </button>
          </div>

          <div className="divide-y divide-white/8 mt-2">
            {collidingUniverses.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  onSelectUniverse(u.id);
                  onNavigate('atlas');
                }}
                className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-white/[0.03] px-2 -mx-2 rounded transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm text-white font-medium">
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      {u.code}
                    </span>
                    <span className="truncate">{u.name}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {u.sector} · Anchor: {u.anchorEntity}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-sm font-semibold text-white tabular-nums">
                    {u.stability}%
                  </div>
                  <RealityStatusText status={u.status} />
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Bottom Open Anomaly Queue */}
      <section aria-label="Recent unresolved anomalies">
        <div className="flex items-end justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              Recent Unresolved Anomalies
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Latest spatial overlaps, entropy spikes, and chronal drift events.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('anomalies')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0"
          >
            Open feed
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/8 text-xs text-slate-400">
                <th className="py-3 pr-4 font-medium">Event</th>
                <th className="py-3 px-4 font-medium">Universe</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium">Severity</th>
                <th className="py-3 pl-4 font-medium text-right">Displacement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8 text-sm">
              {priorityAnomalies.map((item) => (
                <tr
                  key={item.id}
                  onClick={() => onNavigate('anomalies')}
                  className="hover:bg-white/[0.03] cursor-pointer transition-colors"
                >
                  <td className="py-3 pr-4 font-medium text-slate-100">{item.title}</td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                    {item.universeCode}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-400 whitespace-nowrap">
                    {item.category}
                  </td>
                  <td className="py-3 px-4">
                    <SeverityText severity={item.severity} />
                  </td>
                  <td className="py-3 pl-4 font-mono text-xs text-slate-300 text-right tabular-nums whitespace-nowrap">
                    {item.displacementKm} km
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Quiet Quick-Jump Footer Strip */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-white/8">
        <button
          type="button"
          onClick={() => onNavigate('dossiers')}
          className="flex items-center justify-between p-4 rounded border border-white/10 hover:border-emerald-500/40 bg-[#0a0e14]/70 text-left transition-colors"
        >
          <div className="flex items-center gap-3">
            <Layers className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-white">Threat Dossiers</p>
              <p className="text-xs text-slate-400">
                Review known entities, fracture phenomena, and containment assets.
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('protocols')}
          className="flex items-center justify-between p-4 rounded border border-white/10 hover:border-emerald-500/40 bg-[#0a0e14]/70 text-left transition-colors"
        >
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-white">Containment Protocols</p>
              <p className="text-xs text-slate-400">
                Arm or activate sector shields and synchronization relays.
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
        </button>
      </section>
    </div>
  );
};
