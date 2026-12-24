import React, { useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { THREAT_DOSSIERS } from '../../data/seedData';
import type { ThreatDossier } from '../../types/multiverse';
import { SafeImage } from '../ui/SafeImage';
import { RealityStatusText } from '../ui/StatusText';

export const DossiersView: React.FC = () => {
  const [selected, setSelected] = useState<ThreatDossier | null>(null);

  const visualDossiers = THREAT_DOSSIERS.filter((d) => Boolean(d.imageUrl));
  const archiveDossiers = THREAT_DOSSIERS.filter((d) => !d.imageUrl);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
          Threat Dossiers
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Intelligence profiles for original convergence entities, temporal fractures, and orbital containment assets.
        </p>
      </div>

      {/* Featured Visual Dossiers */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6" aria-label="Featured dossiers">
        {visualDossiers.map((dossier) => (
          <article
            key={dossier.id}
            className="flex flex-col border border-white/10 rounded-lg overflow-hidden bg-[#0a0e14]"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#06080b]">
              <SafeImage
                src={dossier.imageUrl}
                alt={`${dossier.name} — ${dossier.classification}`}
                fallbackTitle={dossier.name}
                className="w-full h-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a0e14] via-transparent to-transparent" />
            </div>

            <div className="p-6 flex flex-col flex-1 justify-between gap-4">
              <div>
                <p className="text-xs text-slate-400">
                  {dossier.designation} · {dossier.classification}
                </p>
                <div className="mt-1 flex items-center justify-between gap-3">
                  <h2 className="font-display text-xl font-semibold text-white">
                    {dossier.name}
                  </h2>
                  <RealityStatusText status={dossier.riskRating} />
                </div>
                <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
                  {dossier.summary}
                </p>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-white/8 text-xs">
                <span className="text-slate-400">Origin: {dossier.originUniverse}</span>
                <button
                  type="button"
                  onClick={() => setSelected(dossier)}
                  className="inline-flex items-center gap-1 font-medium text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap"
                >
                  Open Dossier
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>

      {/* Typographic Secondary Archive */}
      <section aria-label="Secondary archive entries" className="space-y-4 pt-2">
        <h2 className="font-display text-lg font-semibold text-white">
          Signal & Phenomenon Archive
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {archiveDossiers.map((dossier) => (
            <article
              key={dossier.id}
              className="border border-white/10 rounded-lg bg-[#0a0e14] p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <p className="text-xs text-slate-400">
                  {dossier.designation} · {dossier.classification}
                </p>
                <div className="mt-1 flex items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-semibold text-white">
                    {dossier.name}
                  </h3>
                  <RealityStatusText status={dossier.riskRating} />
                </div>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  {dossier.summary}
                </p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/8 text-xs">
                <span className="text-slate-400">{dossier.originUniverse}</span>
                <button
                  type="button"
                  onClick={() => setSelected(dossier)}
                  className="inline-flex items-center gap-1 font-medium text-emerald-400 hover:text-emerald-300 transition-colors"
                >
                  Open Dossier
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dossier-dialog-title"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg border border-white/14 bg-[#0a0e14] shadow-2xl">
            {selected.imageUrl && (
              <div className="relative h-56 w-full overflow-hidden bg-[#06080b]">
                <SafeImage
                  src={selected.imageUrl}
                  alt={selected.name}
                  fallbackTitle={selected.name}
                  className="w-full h-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a0e14] via-transparent to-transparent" />
              </div>
            )}

            <div className="p-6 space-y-6">
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <p className="text-xs text-slate-400">
                    {selected.designation} · {selected.classification} · {selected.originUniverse}
                  </p>
                  <h2
                    id="dossier-dialog-title"
                    className="font-display text-2xl font-semibold text-white mt-1"
                  >
                    {selected.name}
                  </h2>
                  <div className="mt-2">
                    <RealityStatusText status={selected.riskRating} />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label={`Close ${selected.name} dossier`}
                  className="p-2 rounded text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-sm text-slate-300 leading-relaxed">{selected.summary}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-xs font-semibold text-slate-200 mb-2">
                    Observed Characteristics
                  </h3>
                  <ul className="space-y-1.5 text-sm text-slate-400 list-disc list-inside">
                    {selected.capabilities.map((cap) => (
                      <li key={cap}>{cap}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-200 mb-2">
                    Recommended Countermeasures
                  </h3>
                  <ul className="space-y-1.5 text-sm text-slate-400 list-disc list-inside">
                    {selected.countermeasures.map((cm) => (
                      <li key={cm}>{cm}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10">
                <h3 className="text-xs font-semibold text-slate-200 mb-3">
                  Recent Sightings
                </h3>
                <div className="divide-y divide-white/8 text-sm">
                  {selected.recentSightings.map((sight) => (
                    <div key={`${sight.date}-${sight.location}`} className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                      <div>
                        <span className="font-medium text-slate-200">{sight.location}</span>
                        <p className="text-xs text-slate-400">{sight.note}</p>
                      </div>
                      <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                        {sight.date}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 text-xs font-medium rounded border border-white/14 text-slate-200 hover:bg-white/5 transition-colors"
                >
                  Close Dossier
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
