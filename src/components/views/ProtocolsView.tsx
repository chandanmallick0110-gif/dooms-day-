import React from 'react';
import { RotateCcw, Shield } from 'lucide-react';
import type { ContainmentProtocol, ProtocolState, ThreatLevel } from '../../types/multiverse';
import { ProtocolStateText, RealityStatusText } from '../ui/StatusText';

interface ProtocolsViewProps {
  protocols: ContainmentProtocol[];
  metrics: {
    convergenceIndex: number;
    averageStability: number;
    threatLevel: ThreatLevel;
    activeProtocolCount: number;
  };
  onSetState: (id: string, state: ProtocolState) => void;
  onResetDemo: () => void;
}

const STATES: ProtocolState[] = ['Standby', 'Armed', 'Active'];

export const ProtocolsView: React.FC<ProtocolsViewProps> = ({
  protocols,
  metrics,
  onSetState,
  onResetDemo,
}) => {
  const totalPowerDraw = protocols
    .filter((p) => p.state === 'Active')
    .reduce((sum, p) => sum + p.powerDrawTw, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
            Containment Protocols
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Activate or stand down sector shielding directives. Active protocols immediately recalibrate reality stability across their target sectors.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetDemo}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded border border-white/14 text-slate-200 hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset Baseline
        </button>
      </div>

      {/* Live Aggregate Impact Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 border border-white/10 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-white/10 bg-[#0a0e14]">
        <div className="p-5">
          <p className="text-xs text-slate-400">Global Risk Index</p>
          <div className="mt-1.5 flex items-baseline gap-3">
            <span className="font-mono text-2xl font-semibold text-white tabular-nums">
              {metrics.convergenceIndex} / 100
            </span>
            <RealityStatusText status={metrics.threatLevel} />
          </div>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-400">Active Directives</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-white tabular-nums">
            {metrics.activeProtocolCount} of {protocols.length}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-400">Active Power Allocation</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-white tabular-nums">
            {totalPowerDraw} TW
          </p>
        </div>
      </section>

      {/* Protocol Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6" aria-label="Protocol directives">
        {protocols.map((protocol) => (
          <article
            key={protocol.id}
            className="border border-white/10 rounded-lg bg-[#0a0e14] p-6 flex flex-col justify-between gap-5"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Shield
                    className={`w-5 h-5 shrink-0 mt-0.5 ${
                      protocol.state === 'Active'
                        ? 'text-emerald-400'
                        : protocol.state === 'Armed'
                        ? 'text-amber-400'
                        : 'text-slate-500'
                    }`}
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="font-display text-lg font-semibold text-white">
                      {protocol.name}
                    </h2>
                    <p className="text-xs text-slate-400">
                      {protocol.scope} · Target: {protocol.targetSector}
                    </p>
                  </div>
                </div>
                <ProtocolStateText state={protocol.state} />
              </div>

              <p className="text-sm text-slate-300 leading-relaxed">
                {protocol.description}
              </p>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs font-mono text-slate-400 tabular-nums pt-1">
                <span>Stability +{protocol.stabilityBoost}%</span>
                <span>Entropy -{protocol.entropyReduction.toFixed(1)}</span>
                <span>Draw {protocol.powerDrawTw} TW</span>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">
                Tradeoff: {protocol.sideEffect}
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 pt-4 border-t border-white/8">
              <span className="text-xs text-slate-500">Operational State</span>
              <div
                className="inline-flex items-center p-1 rounded bg-[#06080b] border border-white/10"
                role="group"
                aria-label={`Set state for ${protocol.name}`}
              >
                {STATES.map((st) => {
                  const active = protocol.state === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onSetState(protocol.id, st)}
                      aria-pressed={active}
                      className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? st === 'Active'
                            ? 'bg-emerald-600 text-white'
                            : st === 'Armed'
                            ? 'bg-amber-600/80 text-white'
                            : 'bg-white/15 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {st}
                    </button>
                  );
                })}
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
};
