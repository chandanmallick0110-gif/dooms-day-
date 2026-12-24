import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  ShieldAlert,
} from 'lucide-react';
import type {
  AnomalySeverity,
  AnomalyStatus,
  ProtocolState,
  RealityStatus,
  ThreatLevel,
} from '../../types/multiverse';

export const RealityStatusText: React.FC<{ status: RealityStatus | ThreatLevel }> = ({
  status,
}) => {
  switch (status) {
    case 'Colliding':
    case 'Extinction':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400 whitespace-nowrap">
          <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {status}
        </span>
      );
    case 'Critical':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-300 whitespace-nowrap">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {status}
        </span>
      );
    case 'Elevated':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400 whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {status}
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {status}
        </span>
      );
  }
};

export const SeverityText: React.FC<{ severity: AnomalySeverity }> = ({ severity }) => {
  const color =
    severity === 'Severe'
      ? 'text-rose-400'
      : severity === 'High'
      ? 'text-amber-300'
      : severity === 'Moderate'
      ? 'text-slate-200'
      : 'text-slate-400';

  return <span className={`text-xs font-medium ${color} whitespace-nowrap`}>{severity}</span>;
};

export const AnomalyStatusText: React.FC<{ status: AnomalyStatus }> = ({ status }) => {
  const color =
    status === 'Open'
      ? 'text-rose-300'
      : status === 'Acknowledged'
      ? 'text-amber-300'
      : 'text-emerald-400';

  return <span className={`text-xs font-medium ${color} whitespace-nowrap`}>{status}</span>;
};

export const ProtocolStateText: React.FC<{ state: ProtocolState }> = ({ state }) => {
  const color =
    state === 'Active'
      ? 'text-emerald-400'
      : state === 'Armed'
      ? 'text-amber-400'
      : 'text-slate-400';

  return <span className={`text-xs font-medium ${color} whitespace-nowrap`}>{state}</span>;
};
