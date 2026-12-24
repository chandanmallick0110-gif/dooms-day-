import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyProtocolEffect,
  computeConvergenceIndex,
  deriveRealityStatus,
  filterAnomalies,
  simulateCollision,
  stabilizeUniverse,
  validateAnomalyInput,
} from './multiverseMath';
import {
  INITIAL_ANOMALIES,
  INITIAL_PROTOCOLS,
  INITIAL_UNIVERSES,
} from '../data/seedData';

test('deriveRealityStatus classifies stability ranges accurately', () => {
  assert.equal(deriveRealityStatus(90, false), 'Stable');
  assert.equal(deriveRealityStatus(65, false), 'Elevated');
  assert.equal(deriveRealityStatus(45, false), 'Critical');
  assert.equal(deriveRealityStatus(30, false), 'Colliding');
  assert.equal(deriveRealityStatus(36, true), 'Colliding');
});

test('computeConvergenceIndex lowers risk when more protocols activate', () => {
  const baseline = computeConvergenceIndex(INITIAL_UNIVERSES, INITIAL_PROTOCOLS);
  const allActive = INITIAL_PROTOCOLS.map((p) => ({ ...p, state: 'Active' as const }));
  const shielded = computeConvergenceIndex(INITIAL_UNIVERSES, allActive);

  assert.ok(baseline.convergenceIndex >= 4 && baseline.convergenceIndex <= 99);
  assert.ok(shielded.convergenceIndex < baseline.convergenceIndex);
  assert.equal(shielded.activeProtocolCount, allActive.length);
});

test('simulateCollision produces deterministic 12-step curve and escalates risk with entropy', () => {
  const uA = INITIAL_UNIVERSES[0];
  const uB = INITIAL_UNIVERSES[1];

  const low = simulateCollision(uA, uB, {
    temporalBleed: 15,
    entropyMultiplier: 0.7,
    anchorDrift: 10,
  });
  const high = simulateCollision(uA, uB, {
    temporalBleed: 90,
    entropyMultiplier: 2.5,
    anchorDrift: 85,
  });

  assert.equal(low.series.length, 12);
  assert.equal(high.series.length, 12);
  assert.ok(high.breachProbability > low.breachProbability);
  assert.ok(high.peakHarmonicStress > low.peakHarmonicStress);
  assert.ok(high.estimatedRiftRadiusKm > low.estimatedRiftRadiusKm);
});

test('applyProtocolEffect updates only target sector universes', () => {
  const protocol = INITIAL_PROTOCOLS.find((p) => p.id === 'pr-bulkhead')!;
  const updated = applyProtocolEffect(INITIAL_UNIVERSES, protocol, true);

  const primeBefore = INITIAL_UNIVERSES.find((u) => u.id === 'u-419')!;
  const primeAfter = updated.find((u) => u.id === 'u-419')!;
  const aegisBefore = INITIAL_UNIVERSES.find((u) => u.id === 'u-512')!;
  const aegisAfter = updated.find((u) => u.id === 'u-512')!;

  assert.ok(primeAfter.stability > primeBefore.stability);
  assert.equal(aegisAfter.stability, aegisBefore.stability);
});

test('stabilizeUniverse raises stability and shifts rolling history', () => {
  const target = INITIAL_UNIVERSES[0];
  const next = stabilizeUniverse(target, 15);
  assert.equal(next.stability, target.stability + 15);
  assert.equal(next.stabilityHistory.length, target.stabilityHistory.length);
  assert.equal(next.stabilityHistory[next.stabilityHistory.length - 1].value, next.stability);
});

test('filterAnomalies filters by search query, severity, and status', () => {
  const severeOpen = filterAnomalies(INITIAL_ANOMALIES, '', 'Severe', 'Open');
  assert.ok(severeOpen.length >= 2);
  assert.ok(severeOpen.every((a) => a.severity === 'Severe' && a.status === 'Open'));

  const searched = filterAnomalies(INITIAL_ANOMALIES, 'Iron Citadel', 'All', 'All');
  assert.equal(searched.length, 1);
  assert.equal(searched[0].id, 'an-901');
  const unmatched = filterAnomalies(INITIAL_ANOMALIES, 'Nonexistent Rift XYZ', 'All', 'All');
  assert.equal(unmatched.length, 0);
});

test('validateAnomalyInput rejects invalid inputs explicitly and accepts complete entries', () => {
  const invalid = validateAnomalyInput({
    title: 'Hi',
    universeId: '',
    severity: 'High',
    category: '',
    displacementKm: '-5',
    description: 'short',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.title);
  assert.ok(invalid.errors.universeId);
  assert.ok(invalid.errors.category);
  assert.ok(invalid.errors.displacementKm);
  assert.ok(invalid.errors.description);

  const valid = validateAnomalyInput({
    title: 'Spatial tremor near orbit ring',
    universeId: 'u-419',
    severity: 'High',
    category: 'Spatial Overlap',
    displacementKm: '125',
    description: 'Optical sensors recorded repeatable harmonic distortion for 18 seconds.',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});
