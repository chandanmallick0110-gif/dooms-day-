import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_ANOMALIES,
  INITIAL_PROTOCOLS,
  INITIAL_UNIVERSES,
} from '../data/seedData';
import type {
  AnomalyEvent,
  AnomalyFormInput,
  AnomalyStatus,
  ContainmentProtocol,
  ProtocolState,
  Universe,
} from '../types/multiverse';
import {
  applyProtocolEffect,
  computeConvergenceIndex,
  stabilizeUniverse,
} from '../utils/multiverseMath';

const STORAGE_KEY = 'doomsday_command_state_v1';

interface PersistedState {
  universes: Universe[];
  anomalies: AnomalyEvent[];
  protocols: ContainmentProtocol[];
  lockdownActive: boolean;
}

function loadPersistedState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        universes: INITIAL_UNIVERSES,
        anomalies: INITIAL_ANOMALIES,
        protocols: INITIAL_PROTOCOLS,
        lockdownActive: false,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      universes: Array.isArray(parsed.universes) && parsed.universes.length > 0 ? parsed.universes : INITIAL_UNIVERSES,
      anomalies: Array.isArray(parsed.anomalies) ? parsed.anomalies : INITIAL_ANOMALIES,
      protocols: Array.isArray(parsed.protocols) && parsed.protocols.length > 0 ? parsed.protocols : INITIAL_PROTOCOLS,
      lockdownActive: Boolean(parsed.lockdownActive),
    };
  } catch {
    return {
      universes: INITIAL_UNIVERSES,
      anomalies: INITIAL_ANOMALIES,
      protocols: INITIAL_PROTOCOLS,
      lockdownActive: false,
    };
  }
}

export function useCommandState() {
  const [state, setState] = useState<PersistedState>(() => loadPersistedState());
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues in restricted browsers
    }
  }, [state]);

  const showNotice = useCallback((message: string) => {
    setNotice(message);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const metrics = useMemo(
    () => computeConvergenceIndex(state.universes, state.protocols),
    [state.universes, state.protocols]
  );

  const openAnomalyCount = useMemo(
    () => state.anomalies.filter((a) => a.status === 'Open').length,
    [state.anomalies]
  );

  const handleStabilizeUniverse = useCallback(
    (universeId: string) => {
      setState((prev) => {
        const target = prev.universes.find((u) => u.id === universeId);
        if (!target) return prev;
        return {
          ...prev,
          universes: prev.universes.map((u) =>
            u.id === universeId ? stabilizeUniverse(u, 14) : u
          ),
        };
      });
      showNotice('Anchor stabilization pulse applied.');
    },
    [showNotice]
  );

  const handleUpdateAnomalyStatus = useCallback(
    (anomalyId: string, nextStatus: AnomalyStatus) => {
      setState((prev) => ({
        ...prev,
        anomalies: prev.anomalies.map((a) =>
          a.id === anomalyId ? { ...a, status: nextStatus } : a
        ),
      }));
      showNotice(`Anomaly marked as ${nextStatus.toLowerCase()}.`);
    },
    [showNotice]
  );

  const handleAddAnomaly = useCallback(
    (input: AnomalyFormInput) => {
      setState((prev) => {
        const target = prev.universes.find((u) => u.id === input.universeId);
        const newEvent: AnomalyEvent = {
          id: `an-${Date.now().toString().slice(-5)}`,
          title: input.title.trim(),
          universeId: input.universeId,
          universeCode: target ? target.code : 'E-000',
          sector: target ? target.sector : 'Prime Lattice',
          severity: input.severity,
          status: 'Open',
          detectedAt: new Date().toISOString(),
          category: input.category.trim(),
          displacementKm: Math.round(Number(input.displacementKm)),
          description: input.description.trim(),
        };
        return {
          ...prev,
          anomalies: [newEvent, ...prev.anomalies],
        };
      });
      showNotice('Field anomaly logged to feed.');
    },
    [showNotice]
  );

  const handleSetProtocolState = useCallback(
    (protocolId: string, nextState: ProtocolState) => {
      setState((prev) => {
        const target = prev.protocols.find((p) => p.id === protocolId);
        if (!target || target.state === nextState) return prev;

        const wasActive = target.state === 'Active';
        const willBeActive = nextState === 'Active';
        let nextUniverses = prev.universes;

        if (!wasActive && willBeActive) {
          nextUniverses = applyProtocolEffect(prev.universes, target, true);
        } else if (wasActive && !willBeActive) {
          nextUniverses = applyProtocolEffect(prev.universes, target, false);
        }

        const nextProtocols = prev.protocols.map((p) =>
          p.id === protocolId
            ? { ...p, state: nextState, lastUpdated: new Date().toISOString() }
            : p
        );

        return {
          ...prev,
          universes: nextUniverses,
          protocols: nextProtocols,
        };
      });
      showNotice(`Protocol set to ${nextState}.`);
    },
    [showNotice]
  );

  const handleToggleLockdown = useCallback(() => {
    setState((prev) => {
      const activating = !prev.lockdownActive;
      let nextUniverses = prev.universes;
      const nextProtocols = prev.protocols.map((p) => {
        if (activating && p.id === 'pr-bulkhead' && p.state !== 'Active') {
          nextUniverses = applyProtocolEffect(nextUniverses, p, true);
          return { ...p, state: 'Active' as ProtocolState, lastUpdated: new Date().toISOString() };
        }
        return p;
      });
      return {
        ...prev,
        lockdownActive: activating,
        universes: nextUniverses,
        protocols: nextProtocols,
      };
    });
    showNotice('Sector lockdown state updated.');
  }, [showNotice]);

  const handleResetDemoData = useCallback(() => {
    setState({
      universes: INITIAL_UNIVERSES,
      anomalies: INITIAL_ANOMALIES,
      protocols: INITIAL_PROTOCOLS,
      lockdownActive: false,
    });
    showNotice('Baseline multiverse telemetry restored.');
  }, [showNotice]);

  return {
    universes: state.universes,
    anomalies: state.anomalies,
    protocols: state.protocols,
    lockdownActive: state.lockdownActive,
    metrics,
    openAnomalyCount,
    notice,
    handleStabilizeUniverse,
    handleUpdateAnomalyStatus,
    handleAddAnomaly,
    handleSetProtocolState,
    handleToggleLockdown,
    handleResetDemoData,
  };
}
