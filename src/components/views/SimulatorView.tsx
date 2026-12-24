import React, { useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Play, RotateCcw, ShieldAlert } from 'lucide-react';
import type { ContainmentProtocol, SimulationResult, Universe, ViewId } from '../../types/multiverse';
import { simulateCollision } from '../../utils/multiverseMath';

interface SimulatorViewProps {
  universes: Universe[];
  protocols: ContainmentProtocol[];
  onAuthorizeProtocol: (protocolId: string) => void;
  onNavigate: (view: ViewId) => void;
}

export const SimulatorView: React.FC<SimulatorViewProps> = ({
  universes,
  protocols,
  onAuthorizeProtocol,
  onNavigate,
}) => {
  const [universeAId, setUniverseAId] = useState(universes[0]?.id ?? 'u-419');
  const [universeBId, setUniverseBId] = useState(universes[1]?.id ?? 'u-216');
  const [temporalBleed, setTemporalBleed] = useState(62);
  const [entropyMultiplier, setEntropyMultiplier] = useState(1.4);
  const [anchorDrift, setAnchorDrift] = useState(48);

  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<SimulationResult>(() =>
    simulateCollision(universes[0], universes[1], {
      temporalBleed: 62,
      entropyMultiplier: 1.4,
      anchorDrift: 48,
    })
  );

  const recommendedProtocol = useMemo(
    () => protocols.find((p) => p.id === lastResult.recommendedProtocolId) ?? protocols[0],
    [protocols, lastResult]
  );

  const handleRunSimulation = () => {
    if (universeAId === universeBId) {
      setValidationMessage('Select two distinct universes to simulate an incursion corridor.');
      return;
    }
    const uA = universes.find((u) => u.id === universeAId);
    const uB = universes.find((u) => u.id === universeBId);
    if (!uA || !uB) return;

    setValidationMessage(null);
    setLastResult(
      simulateCollision(uA, uB, {
        temporalBleed,
        entropyMultiplier,
        anchorDrift,
      })
    );
  };

  const handleReset = () => {
    setUniverseAId(universes[0]?.id ?? 'u-419');
    setUniverseBId(universes[1]?.id ?? 'u-216');
    setTemporalBleed(62);
    setEntropyMultiplier(1.4);
    setAnchorDrift(48);
    setValidationMessage(null);
    setLastResult(
      simulateCollision(universes[0], universes[1], {
        temporalBleed: 62,
        entropyMultiplier: 1.4,
        anchorDrift: 48,
      })
    );
  };

  const pairA = universes.find((u) => u.id === lastResult.universeAId);
  const pairB = universes.find((u) => u.id === lastResult.universeBId);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
          Incursion Engine
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Model harmonic stress and breach probability between any two converging realities, then deploy the recommended containment directive.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Parameter Controls */}
        <section
          aria-label="Simulation parameters"
          className="lg:col-span-4 border border-white/10 rounded-lg bg-[#0a0e14] p-6 space-y-5"
        >
          <h2 className="font-display text-lg font-semibold text-white">
            Scenario Parameters
          </h2>

          <div className="space-y-2">
            <label htmlFor="sim-universe-a" className="block text-xs text-slate-300">
              Primary Universe
            </label>
            <select
              id="sim-universe-a"
              value={universeAId}
              onChange={(e) => setUniverseAId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded border border-white/14 bg-[#06080b] text-white focus:outline-none focus:border-emerald-500"
            >
              {universes.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.code} — {u.name} ({u.stability}%)
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="sim-universe-b" className="block text-xs text-slate-300">
              Intersecting Universe
            </label>
            <select
              id="sim-universe-b"
              value={universeBId}
              onChange={(e) => setUniverseBId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded border border-white/14 bg-[#06080b] text-white focus:outline-none focus:border-emerald-500"
            >
              {universes.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.code} — {u.name} ({u.stability}%)
                </option>
              ))}
            </select>
          </div>

          {validationMessage && (
            <p role="alert" className="text-xs text-rose-400">
              {validationMessage}
            </p>
          )}

          <div className="space-y-4 pt-2 border-t border-white/10">
            <div>
              <div className="flex justify-between text-xs mb-2">
                <label htmlFor="slider-bleed" className="text-slate-300">
                  Temporal Bleed
                </label>
                <span className="font-mono text-white tabular-nums">{temporalBleed}%</span>
              </div>
              <input
                id="slider-bleed"
                type="range"
                min={0}
                max={100}
                step={1}
                value={temporalBleed}
                onChange={(e) => setTemporalBleed(Number(e.target.value))}
                className="w-full command-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-2">
                <label htmlFor="slider-entropy" className="text-slate-300">
                  Entropy Multiplier
                </label>
                <span className="font-mono text-white tabular-nums">
                  {entropyMultiplier.toFixed(1)}x
                </span>
              </div>
              <input
                id="slider-entropy"
                type="range"
                min={0.5}
                max={3.0}
                step={0.1}
                value={entropyMultiplier}
                onChange={(e) => setEntropyMultiplier(Number(e.target.value))}
                className="w-full command-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-2">
                <label htmlFor="slider-drift" className="text-slate-300">
                  Anchor Drift Offset
                </label>
                <span className="font-mono text-white tabular-nums">{anchorDrift}%</span>
              </div>
              <input
                id="slider-drift"
                type="range"
                min={0}
                max={100}
                step={1}
                value={anchorDrift}
                onChange={(e) => setAnchorDrift(Number(e.target.value))}
                className="w-full command-slider"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={handleRunSimulation}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded bg-emerald-600 text-white hover:bg-emerald-500 transition-colors"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              Run Simulation
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset simulation parameters"
              className="p-2.5 rounded border border-white/12 text-slate-300 hover:text-white hover:bg-white/5 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Results & Forecast Chart */}
        <section className="lg:col-span-8 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 border border-white/10 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-white/10 bg-[#0a0e14]">
            <div className="p-4">
              <p className="text-xs text-slate-400">Breach Probability</p>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
                {lastResult.breachProbability}%
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-slate-400">Peak Stress</p>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
                {lastResult.peakHarmonicStress}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-slate-400">Est. Rift Radius</p>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
                {lastResult.estimatedRiftRadiusKm} km
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-slate-400">Time to Impact</p>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
                {lastResult.timeToImpactHours} h
              </p>
            </div>
          </div>

          <div className="border border-white/10 rounded-lg bg-[#0a0e14] p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/10">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  {pairA?.code ?? ''} vs. {pairB?.code ?? ''} Forecast Curve
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Outcome projection: <strong className={
                    lastResult.outcome === 'Total Incursion'
                      ? 'text-rose-400'
                      : lastResult.outcome === 'Partial Overlap'
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }>{lastResult.outcome}</strong>
                </p>
              </div>
              <span className="text-xs text-slate-400 font-mono">12-step horizon (24h)</span>
            </div>

            <div className="mt-5 h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={lastResult.series} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                  <XAxis
                    dataKey="hour"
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
                      backgroundColor: '#06080b',
                      border: '1px solid rgba(255,255,255,0.14)',
                      fontSize: '12px',
                      fontFamily: 'JetBrains Mono',
                    }}
                  />
                  <Bar
                    dataKey="breachRisk"
                    name="Breach Risk (%)"
                    fill="rgba(225, 29, 72, 0.35)"
                    radius={[2, 2, 0, 0]}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="harmonicStress"
                    name="Harmonic Stress"
                    stroke="#d97706"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="combinedStability"
                    name="Combined Stability (%)"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-6 text-xs text-slate-400">
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-2 bg-rose-500/50 rounded-xs inline-block" aria-hidden="true" />
                Breach Risk (%)
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-0.5 bg-amber-500 inline-block" aria-hidden="true" />
                Harmonic Stress
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-0.5 bg-emerald-500 inline-block" aria-hidden="true" />
                Combined Stability (%)
              </span>
            </div>
          </div>

          {recommendedProtocol && (
            <div className="border border-white/10 rounded-lg bg-[#0a0e14] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs text-slate-400">Recommended Containment Action</p>
                  <p className="text-sm font-semibold text-white mt-0.5">
                    {recommendedProtocol.name} · {recommendedProtocol.targetSector}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    {recommendedProtocol.description}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onAuthorizeProtocol(recommendedProtocol.id);
                  onNavigate('protocols');
                }}
                className="px-4 py-2 text-xs font-semibold rounded bg-emerald-600 text-white hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0"
              >
                {recommendedProtocol.state === 'Active'
                  ? 'View Active Protocol'
                  : 'Authorize Containment'}
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
