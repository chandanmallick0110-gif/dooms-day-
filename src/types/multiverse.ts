export type RealityStatus = 'Stable' | 'Elevated' | 'Critical' | 'Colliding';

export type ThreatLevel = 'Stable' | 'Elevated' | 'Critical' | 'Extinction';

export type AnomalySeverity = 'Low' | 'Moderate' | 'High' | 'Severe';

export type AnomalyStatus = 'Open' | 'Acknowledged' | 'Resolved';

export type ProtocolState = 'Standby' | 'Armed' | 'Active';

export type ViewId =
  | 'overview'
  | 'atlas'
  | 'simulator'
  | 'anomalies'
  | 'dossiers'
  | 'protocols';

export interface Universe {
  id: string;
  code: string;
  name: string;
  sector: string;
  classification: string;
  status: RealityStatus;
  stability: number; // 0 - 100
  entropyRate: number; // 0 - 10
  temporalDriftHours: number;
  populationBillions: number;
  anchorEntity: string;
  divergenceCause: string;
  linkedUniverseId?: string;
  position: [number, number, number];
  orbitRadius: number;
  orbitSpeed: number;
  stabilityHistory: Array<{ cycle: string; value: number }>;
  notes: string;
}

export interface AnomalyEvent {
  id: string;
  title: string;
  universeId: string;
  universeCode: string;
  sector: string;
  severity: AnomalySeverity;
  status: AnomalyStatus;
  detectedAt: string;
  category: string;
  displacementKm: number;
  description: string;
}

export interface ContainmentProtocol {
  id: string;
  name: string;
  scope: string;
  description: string;
  state: ProtocolState;
  stabilityBoost: number;
  entropyReduction: number;
  powerDrawTw: number;
  sideEffect: string;
  targetSector: string;
  lastUpdated: string;
}

export interface ThreatDossier {
  id: string;
  designation: string;
  name: string;
  classification: string;
  originUniverse: string;
  riskRating: RealityStatus;
  imageUrl?: string;
  summary: string;
  capabilities: string[];
  countermeasures: string[];
  recentSightings: Array<{ date: string; location: string; note: string }>;
}

export interface SimulationParams {
  temporalBleed: number; // 0 - 100
  entropyMultiplier: number; // 0.5 - 3.0
  anchorDrift: number; // 0 - 100
}

export interface SimulationStep {
  hour: string;
  combinedStability: number;
  harmonicStress: number;
  breachRisk: number;
}

export interface SimulationResult {
  universeAId: string;
  universeBId: string;
  peakHarmonicStress: number;
  breachProbability: number;
  estimatedRiftRadiusKm: number;
  timeToImpactHours: number;
  outcome: 'Contained' | 'Partial Overlap' | 'Total Incursion';
  recommendedProtocolId: string;
  series: SimulationStep[];
}

export interface AnomalyFormInput {
  title: string;
  universeId: string;
  severity: AnomalySeverity;
  category: string;
  displacementKm: string;
  description: string;
}
