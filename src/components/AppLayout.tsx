import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Kanban,
  CalendarClock,
  BarChart3,
  Settings,
  ShieldCheck,
  Lock,
  Unlock,
  Wifi,
  WifiOff,
  Download,
  LogOut,
  Building2,
  ExternalLink,
  BookOpen
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { buildWhatsAppUrl, getTodayISO } from '../lib/formatters';
import { STYLEINN_WHATSAPP } from '../lib/firebase';
import { PinModal } from './PinModal';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/pipeline', label: 'Pipeline', icon: Kanban, end: false },
  { to: '/follow-ups', label: 'Follow-Ups', icon: CalendarClock, end: false },
  { to: '/reports', label: 'Reports', icon: BarChart3, end: false },
  { to: '/settings', label: 'Settings', icon: Settings, end: false }
];

export const AppLayout: React.FC = () => {
  const {
    company,
    leads,
    isDemoMode,
    isSuperAdmin,
    accessMode,
    offlineSync,
    setAccessModeWithPin,
    signOut,
    exitDemoMode,
    showToast
  } = useCRM();
  const { canInstall, promptInstall } = usePwaInstall();
  const navigate = useNavigate();
  const [pinModalOpen, setPinModalOpen] = useState(false);

  const today = getTodayISO();
  const dueCount = leads.filter(
    (l) => l.stage !== 'won' && l.stage !== 'lost' && l.next_followup_date && l.next_followup_date <= today
  ).length;

  const handleToggleMode = () => {
    if (accessMode === 'owner') {
      setAccessModeWithPin('rep');
    } else {
      setPinModalOpen(true);
    }
  };

  const handleInstall = async () => {
    const res = await promptInstall();
    if (res === 'accepted') {
      showToast('StyleInn CRM installed on your device!');
    }
  };

  const handleSignOut = async () => {
    if (isDemoMode) {
      exitDemoMode();
      navigate('/login');
      return;
    }
    await signOut();
    navigate('/login');
  };

  const demoCtaUrl = buildWhatsAppUrl(
    STYLEINN_WHATSAPP,
    'Assalam-o-Alaikum Style Inn! I just tried the StyleInn Sales CRM Live Demo and would like to set it up for my business.'
  );

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#141619] flex flex-col">
      {/* Slim Live Demo Top Banner */}
      {isDemoMode && (
        <div className="bg-[#141619] text-[#FAF8F5] px-3 sm:px-6 py-2 text-xs flex flex-wrap items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2 font-medium">
            <span className="inline-block w-2 h-2 rounded-full bg-[#14B8A6]" />
            <span>
              Live Demo Mode — <strong className="font-semibold">Al-Fatah Solar CRM</strong>{' '}
              <span className="font-mono-num text-[#FAF8F5]/75">(Owner PIN: 1234)</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/guide"
              className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white px-3 py-1 rounded-full font-semibold transition-colors"
            >
              <BookOpen className="w-3 h-3 text-[#5EEAD4]" />
              User Guide &amp; Advantages
            </Link>
            <a
              href={demoCtaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-[#0F766E] hover:bg-[#115E59] text-white px-3 py-1 rounded-full font-semibold transition-colors"
            >
              Get This For Your Business
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        {/* Desktop Sleek Left Sidebar */}
        <aside className="hidden md:flex md:flex-col w-64 shrink-0 bg-white border-r border-[#E7E2DA] no-print">
          <div className="p-5 border-b border-[#E7E2DA]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0F766E] text-[#FAF8F5] flex items-center justify-center font-heading font-extrabold text-sm tracking-tight">
                SI
              </div>
              <div className="min-w-0">
                <div className="font-heading font-bold text-base text-[#141619] truncate">
                  {company?.name || 'StyleInn CRM'}
                </div>
                <div className="text-[11px] text-[#5B616A] truncate">
                  {company?.city || 'styleinn.co.uk'}
                </div>
              </div>
            </div>
          </div>

          <nav className="flex-1 p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center justify-between gap-3 px-3.5 h-11 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#0F766E] text-white shadow-sm'
                        : 'text-[#5B616A] hover:text-[#141619] hover:bg-[#FAF8F5]'
                    }`
                  }
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </span>
                  {item.to === '/follow-ups' && dueCount > 0 && (
                    <span className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#DC2626] text-white">
                      {dueCount}
                    </span>
                  )}
                </NavLink>
              );
            })}

            <NavLink
              to="/guide"
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 h-11 rounded-xl text-sm font-medium transition-colors mt-2 ${
                  isActive
                    ? 'bg-[#0F766E] text-white shadow-sm'
                    : 'text-[#141619] bg-[#FAF8F5] hover:bg-[#F1ECE4] border border-[#E7E2DA]'
                }`
              }
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              Guide &amp; Advantages
            </NavLink>

            {isSuperAdmin && (
              <NavLink
                to="/super-admin"
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 h-11 rounded-xl text-sm font-medium transition-colors mt-3 border border-dashed border-[#E7E2DA] ${
                    isActive
                      ? 'bg-[#141619] text-white'
                      : 'text-[#141619] hover:bg-[#FAF8F5]'
                  }`
                }
              >
                <ShieldCheck className="w-4 h-4 shrink-0 text-[#0F766E]" />
                Super Admin
              </NavLink>
            )}
          </nav>

          <div className="p-3 border-t border-[#E7E2DA] space-y-2">
            {canInstall && (
              <button
                type="button"
                onClick={handleInstall}
                className="w-full h-11 rounded-xl bg-[#FAF8F5] hover:bg-[#F1ECE4] border border-[#E7E2DA] text-xs font-semibold text-[#141619] flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4 text-[#0F766E]" />
                Install App
              </button>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full h-11 rounded-xl text-xs font-semibold text-[#5B616A] hover:text-[#DC2626] hover:bg-red-50/70 flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              {isDemoMode ? 'Exit Demo / Login' : 'Sign Out'}
            </button>
          </div>
        </aside>

        {/* Main Content Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Header */}
          <header className="sticky top-0 z-30 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-[#E7E2DA] px-4 sm:px-6 h-16 flex items-center justify-between gap-3 no-print">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="md:hidden w-9 h-9 rounded-xl bg-[#0F766E] text-white flex items-center justify-center font-heading font-bold text-xs shrink-0">
                SI
              </div>
              <div className="min-w-0">
                <div className="font-heading font-bold text-sm sm:text-base text-[#141619] truncate flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#0F766E] hidden sm:inline shrink-0" />
                  <span className="truncate">{company?.name || 'StyleInn CRM'}</span>
                </div>
                <div className="text-[11px] text-[#5B616A] hidden sm:block">
                  {company?.owner_name ? `Owner: ${company.owner_name}` : 'Multi-Tenant Sales Workspace'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Online / Offline Status Pill */}
              <div
                className={`hidden sm:inline-flex items-center gap-1.5 px-3 h-9 rounded-full text-xs font-semibold border ${
                  offlineSync.isOnline
                    ? 'bg-white border-[#E7E2DA] text-[#0F766E]'
                    : 'bg-amber-50 border-amber-200 text-[#D97706]'
                }`}
                title={
                  offlineSync.pendingCount > 0
                    ? `${offlineSync.pendingCount} changes queued for sync`
                    : 'All data synced locally'
                }
              >
                {offlineSync.isOnline ? (
                  <>
                    <Wifi className="w-3.5 h-3.5" />
                    <span>
                      {offlineSync.isSyncing
                        ? 'Syncing...'
                        : offlineSync.pendingCount > 0
                        ? `Online • ${offlineSync.pendingCount} Queued`
                        : 'Online • Synced'}
                    </span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3.5 h-3.5" />
                    <span>Offline Mode</span>
                  </>
                )}
              </div>

              {/* Mobile Install App button */}
              {canInstall && (
                <button
                  type="button"
                  onClick={handleInstall}
                  className="md:hidden h-9 px-2.5 rounded-full bg-white border border-[#E7E2DA] text-xs font-semibold text-[#0F766E] flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  Install
                </button>
              )}

              {/* Owner Mode <-> Sales Rep Mode Toggle */}
              <button
                type="button"
                onClick={handleToggleMode}
                className={`h-9 sm:h-10 px-3 sm:px-3.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                  accessMode === 'owner'
                    ? 'bg-[#0F766E] text-white border-[#0F766E] hover:bg-[#115E59]'
                    : 'bg-white text-[#D97706] border-amber-300 hover:bg-amber-50'
                }`}
                title={
                  accessMode === 'owner'
                    ? 'Click to switch to Sales Rep Mode'
                    : 'Click and enter Owner PIN to unlock Owner Mode'
                }
              >
                {accessMode === 'owner' ? (
                  <>
                    <Unlock className="w-3.5 h-3.5" />
                    <span>Owner Mode</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Sales Rep Mode</span>
                  </>
                )}
              </button>
            </div>
          </header>

          {/* Main Page Outlet */}
          <main className="flex-1 p-4 sm:p-6 pb-24 md:pb-8 max-w-7xl w-full mx-auto">
            <Outlet />
          </main>
        </div>
      </div>

      {/* Bottom Mobile Navigation (44px+ touch targets) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E7E2DA] px-1 pt-1 pb-safe no-print">
        <div className="grid grid-cols-5 gap-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative flex flex-col items-center justify-center min-h-[52px] rounded-xl text-[11px] font-semibold transition-colors ${
                    isActive ? 'text-[#0F766E] bg-[#0F766E]/8' : 'text-[#5B616A]'
                  }`
                }
              >
                <Icon className="w-5 h-5 mb-0.5" />
                <span className="truncate max-w-full px-0.5">{item.label}</span>
                {item.to === '/follow-ups' && dueCount > 0 && (
                  <span className="absolute top-1.5 right-3 font-mono-num text-[9px] font-bold min-w-[16px] h-4 px-1 rounded-full bg-[#DC2626] text-white flex items-center justify-center">
                    {dueCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>

      <PinModal isOpen={pinModalOpen} onClose={() => setPinModalOpen(false)} />
    </div>
  );
};
