import type {
  AnomalyEvent,
  AnomalyFormInput,
  AnomalySeverity,
  AnomalyStatus,
  ContainmentProtocol,
  RealityStatus,
  SimulationParams,
  SimulationResult,
  SimulationStep,
  ThreatLevel,
  Universe,
} from '../types/multiverse';

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function deriveRealityStatus(stability: number, linked?: boolean): RealityStatus {
  if (stability <= 34 || (linked && stability <= 38)) {
    return 'Colliding';
  }
  if (stability <= 52) {
    return 'Critical';
  }
  if (stability <= 72) {
    return 'Elevated';
  }
  return 'Stable';
}

export function computeConvergenceIndex(
  universes: Universe[],
  protocols: ContainmentProtocol[]
): {
  convergenceIndex: number; // 0 (calm) - 100 (extinction)
  averageStability: number;
  threatLevel: ThreatLevel;
  estimatedHoursToCollapse: number;
  activeProtocolCount: number;
  collidingCount: number;
} {
  if (universes.length === 0) {
    return {
      convergenceIndex: 0,
      averageStability: 100,
      threatLevel: 'Stable',
      estimatedHoursToCollapse: 999,
      activeProtocolCount: 0,
      collidingCount: 0,
    };
  }

  const totalStability = universes.reduce((sum, u) => sum + u.stability, 0);
  const averageStability = totalStability / universes.length;
  const averageEntropy =
    universes.reduce((sum, u) => sum + u.entropyRate, 0) / universes.length;

  const activeProtocols = protocols.filter((p) => p.state === 'Active');
  const stabilityBonus = activeProtocols.reduce((sum, p) => sum + p.stabilityBoost * 0.45, 0);
  const entropyDamping = activeProtocols.reduce((sum, p) => sum + p.entropyReduction * 0.65, 0);

  const collidingCount = universes.filter((u) => u.status === 'Colliding').length;
  const criticalCount = universes.filter((u) => u.status === 'Critical').length;

  const rawRisk =
    (100 - averageStability) * 0.72 +
    averageEntropy * 4.4 +
    collidingCount * 6.5 +
    criticalCount * 2.5 -
    stabilityBonus -
    entropyDamping;

  const convergenceIndex = Math.round(clamp(rawRisk, 4, 99));

  let threatLevel: ThreatLevel = 'Stable';
  if (convergenceIndex >= 82) {
    threatLevel = 'Extinction';
  } else if (convergenceIndex >= 62) {
    threatLevel = 'Critical';
  } else if (convergenceIndex >= 38) {
    threatLevel = 'Elevated';
  }

  const effectiveDecay = Math.max(0.4, averageEntropy - entropyDamping * 0.45);
  const estimatedHoursToCollapse = Math.round(
    clamp(((100 - convergenceIndex) / effectiveDecay) * 4.2, 1.5, 480)
  );

  return {
    convergenceIndex,
    averageStability: Math.round(clamp(averageStability, 0, 100)),
    threatLevel,
    estimatedHoursToCollapse,
    activeProtocolCount: activeProtocols.length,
    collidingCount,
  };
}

export function simulateCollision(
  universeA: Universe,
  universeB: Universe,
  params: SimulationParams
): SimulationResult {
  const driftDelta = Math.abs(universeA.temporalDriftHours - universeB.temporalDriftHours);
  const baseEntropy = (universeA.entropyRate + universeB.entropyRate) / 2;
  const baseStability = (universeA.stability + universeB.stability) / 2;

  const effectiveEntropy = baseEntropy * clamp(params.entropyMultiplier, 0.5, 3);
  const bleedFactor = clamp(params.temporalBleed, 0, 100) / 100;
  const anchorFactor = clamp(params.anchorDrift, 0, 100) / 100;

  const peakHarmonicStress = Math.round(
    clamp(
      effectiveEntropy * 2.6 +
        driftDelta * 0.75 +
        bleedFactor * 22 +
        anchorFactor * 18 +
        (100 - baseStability) * 0.24,
      8,
      100
    )
  );

  const breachProbability = Math.round(
    clamp(
      peakHarmonicStress * 0.86 +
        (universeA.linkedUniverseId === universeB.id ? 10 : 0) -
        baseStability * 0.14,
      4,
      99
    )
  );

  const estimatedRiftRadiusKm = Math.round(
    clamp(18 + peakHarmonicStress * 12.4 + bleedFactor * 320, 15, 2200)
  );

  const timeToImpactHours = Number(
    clamp(72 - peakHarmonicStress * 0.62 - anchorFactor * 14, 1.2, 96).toFixed(1)
  );

  let outcome: SimulationResult['outcome'] = 'Contained';
  let recommendedProtocolId = 'pr-anchor-sync';
  if (breachProbability >= 72) {
    outcome = 'Total Incursion';
    recommendedProtocolId = 'pr-null-pulse';
  } else if (breachProbability >= 42) {
    outcome = 'Partial Overlap';
    recommendedProtocolId = 'pr-bulkhead';
  }

  const series: SimulationStep[] = [];
  for (let i = 0; i < 12; i += 1) {
    const progress = i / 11;
    const harmonicWave = Math.sin(progress * Math.PI * 1.35) * 8;
    const combinedStability = Math.round(
      clamp(
        baseStability - progress * (peakHarmonicStress * 0.72) + (1 - bleedFactor) * 5,
        4,
        98
      )
    );
    const harmonicStress = Math.round(
      clamp(
        18 + progress * (peakHarmonicStress - 14) + harmonicWave,
        5,
        100
      )
    );
    const breachRisk = Math.round(
      clamp(progress * progress * breachProbability + (anchorFactor * 12 * progress), 2, 99)
    );

    series.push({
      hour: `T+${i * 2}h`,
      combinedStability,
      harmonicStress,
      breachRisk,
    });
  }

  return {
    universeAId: universeA.id,
    universeBId: universeB.id,
    peakHarmonicStress,
    breachProbability,
    estimatedRiftRadiusKm,
    timeToImpactHours,
    outcome,
    recommendedProtocolId,
    series,
  };
}

export function applyProtocolEffect(
  universes: Universe[],
  protocol: ContainmentProtocol,
  activating: boolean
): Universe[] {
  const direction = activating ? 1 : -1;
  return universes.map((u) => {
    const matchesSector =
      protocol.targetSector === 'All Sectors' || u.sector === protocol.targetSector;
    if (!matchesSector) {
      return u;
    }

    const nextStability = Math.round(
      clamp(u.stability + protocol.stabilityBoost * 0.65 * direction, 12, 98)
    );
    const nextEntropy = Number(
      clamp(u.entropyRate - protocol.entropyReduction * 0.55 * direction, 0.5, 9.8).toFixed(1)
    );

    return {
      ...u,
      stability: nextStability,
      entropyRate: nextEntropy,
      status: deriveRealityStatus(nextStability, Boolean(u.linkedUniverseId)),
    };
  });
}

export function stabilizeUniverse(universe: Universe, amount = 12): Universe {
  const nextStability = Math.round(clamp(universe.stability + amount, 5, 99));
  const nextEntropy = Number(clamp(universe.entropyRate - amount * 0.08, 0.5, 9.8).toFixed(1));
  const lastCycleNum = universe.stabilityHistory.length;
  const nextHistory = [
    ...universe.stabilityHistory.slice(1),
    { cycle: `T+${lastCycleNum}`, value: nextStability },
  ];

  return {
    ...universe,
    stability: nextStability,
    entropyRate: nextEntropy,
    status: deriveRealityStatus(nextStability, Boolean(universe.linkedUniverseId)),
    stabilityHistory: nextHistory,
  };
}

export function filterAnomalies(
  anomalies: AnomalyEvent[],
  query: string,
  severity: AnomalySeverity | 'All',
  status: AnomalyStatus | 'All'
): AnomalyEvent[] {
  const normalized = query.trim().toLowerCase();
  return anomalies.filter((item) => {
    if (severity !== 'All' && item.severity !== severity) return false;
    if (status !== 'All' && item.status !== status) return false;
    if (!normalized) return true;
    return (
      item.title.toLowerCase().includes(normalized) ||
      item.universeCode.toLowerCase().includes(normalized) ||
      item.sector.toLowerCase().includes(normalized) ||
      item.category.toLowerCase().includes(normalized) ||
      item.description.toLowerCase().includes(normalized)
    );
  });
}

export function validateAnomalyInput(
  input: AnomalyFormInput
): { valid: boolean; errors: Partial<Record<keyof AnomalyFormInput, string>> } {
  const errors: Partial<Record<keyof AnomalyFormInput, string>> = {};

  if (input.title.trim().length < 4) {
    errors.title = 'Enter a concise title of at least 4 characters.';
  }
  if (!input.universeId.trim()) {
    errors.universeId = 'Select a target universe.';
  }
  if (input.category.trim().length < 3) {
    errors.category = 'Specify an anomaly category.';
  }

  const parsedDisplacement = Number(input.displacementKm);
  if (
    input.displacementKm.trim() === '' ||
    Number.isNaN(parsedDisplacement) ||
    parsedDisplacement <= 0 ||
    parsedDisplacement > 50000
  ) {
    errors.displacementKm = 'Enter a positive displacement between 1 and 50,000 km.';
  }

  if (input.description.trim().length < 10) {
    errors.description = 'Provide at least 10 characters of field observation detail.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
