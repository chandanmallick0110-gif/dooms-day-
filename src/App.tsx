import React, { useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Menu, ShieldAlert, X } from 'lucide-react';
import { useCommandState } from './hooks/useCommandState';
import type { ViewId } from './types/multiverse';
import { OverviewView } from './components/views/OverviewView';
import { AtlasView } from './components/views/AtlasView';
import { SimulatorView } from './components/views/SimulatorView';
import { AnomaliesView } from './components/views/AnomaliesView';
import { DossiersView } from './components/views/DossiersView';
import { ProtocolsView } from './components/views/ProtocolsView';

interface NavItem {
  id: ViewId;
  label: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'atlas', label: 'Atlas' },
  { id: 'simulator', label: 'Simulator' },
  { id: 'anomalies', label: 'Anomalies' },
  { id: 'dossiers', label: 'Dossiers' },
  { id: 'protocols', label: 'Protocols' },
];

export default function App() {
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [selectedUniverseId, setSelectedUniverseId] = useState<string | null>('u-419');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const {
    universes,
    anomalies,
    protocols,
    lockdownActive,
    metrics,
    notice,
    handleStabilizeUniverse,
    handleUpdateAnomalyStatus,
    handleAddAnomaly,
    handleSetProtocolState,
    handleToggleLockdown,
    handleResetDemoData,
  } = useCommandState();

  const handleNavigate = (view: ViewId) => {
    setActiveView(view);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="min-h-screen bg-[#06080b] text-slate-100 flex flex-col"
        data-lockdown={lockdownActive ? 'active' : 'inactive'}
        data-view={activeView}
      >
        {/* Clean 3-Zone Top Bar Contract */}
        <header className="sticky top-0 z-40 h-16 bg-[#06080b]/95 border-b border-white/10">
          <div className="max-w-[1360px] mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
            {/* Zone 1: Single-element brand wordmark */}
            <button
              type="button"
              onClick={() => handleNavigate('overview')}
              className="font-display text-xl font-bold tracking-[0.14em] text-white hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400 rounded"
            >
              DOOMSDAY
            </button>

            {/* Zone 2: Concise single-line navigation links */}
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-6 text-sm"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative py-1 font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'text-white'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <motion.span
                        layoutId="nav-underline"
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-emerald-400"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleToggleLockdown}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 ${
                  lockdownActive
                    ? 'bg-amber-600 text-white hover:bg-amber-500'
                    : 'bg-emerald-600 text-white hover:bg-emerald-500'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                {lockdownActive ? 'Lift Lockdown' : 'Engage Lockdown'}
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
                className="md:hidden p-2 rounded border border-white/12 text-slate-300 hover:text-white"
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              aria-label="Mobile navigation"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16 }}
              className="md:hidden fixed top-16 inset-x-0 z-30 border-b border-white/12 bg-[#0a0e14] p-4 space-y-1 shadow-xl"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full text-left px-3 py-2.5 rounded text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-emerald-600/20 text-emerald-300'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </motion.nav>
          )}
        </AnimatePresence>

        {/* Main Command Content */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeView === 'overview' && (
                <OverviewView
                  universes={universes}
                  anomalies={anomalies}
                  protocols={protocols}
                  lockdownActive={lockdownActive}
                  metrics={metrics}
                  onNavigate={handleNavigate}
                  onSelectUniverse={setSelectedUniverseId}
                />
              )}

              {activeView === 'atlas' && (
                <AtlasView
                  universes={universes}
                  selectedUniverseId={selectedUniverseId}
                  onSelectUniverse={setSelectedUniverseId}
                  onStabilizeUniverse={handleStabilizeUniverse}
                  lockdownActive={lockdownActive}
                />
              )}

              {activeView === 'simulator' && (
                <SimulatorView
                  universes={universes}
                  protocols={protocols}
                  onAuthorizeProtocol={(protocolId) =>
                    handleSetProtocolState(protocolId, 'Active')
                  }
                  onNavigate={handleNavigate}
                />
              )}

              {activeView === 'anomalies' && (
                <AnomaliesView
                  anomalies={anomalies}
                  universes={universes}
                  onUpdateStatus={handleUpdateAnomalyStatus}
                  onAddAnomaly={handleAddAnomaly}
                />
              )}

              {activeView === 'dossiers' && <DossiersView />}

              {activeView === 'protocols' && (
                <ProtocolsView
                  protocols={protocols}
                  metrics={metrics}
                  onSetState={handleSetProtocolState}
                  onResetDemo={handleResetDemoData}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Quiet Footer (No Telemetry Tickers) */}
        <footer className="border-t border-white/8 bg-[#06080b] py-6 px-4 sm:px-6 lg:px-8">
          <div className="max-w-[1360px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
            <p>
              DOOMSDAY — Multiverse Control Center · Unofficial original fan-made sci-fi concept project.
            </p>
            <p>All universes, entities, and visuals are fictional portfolio data.</p>
          </div>
        </footer>

        {/* Transient Action Confirmation */}
        <AnimatePresence>
          {notice && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded border border-emerald-500/40 bg-[#0a0e14] text-xs font-medium text-emerald-200 shadow-lg"
            >
              {notice}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
