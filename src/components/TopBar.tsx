import { Power, PauseCircle } from 'lucide-react';
import { AppTab } from '../types/munni';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  isPaused: boolean;
  onTogglePause: () => void;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: 'dashboard', label: 'ড্যাশবোর্ড' },
  { id: 'chat', label: 'চ্যাট' },
  { id: 'memories', label: 'স্মৃতি' },
  { id: 'life', label: 'জীবনযাপন' },
  { id: 'controls', label: 'কন্ট্রোল ও রুট' },
];

export function TopBar({
  activeTab,
  onSelectTab,
  isPaused,
  onTogglePause,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-cyan-500/20 bg-[#030712]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onSelectTab('dashboard')}
          className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-md px-1"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="h-5 w-5 text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.75)]"
            fill="currentColor"
          >
            <path d="M12 1L14.8 9.2L23 12L14.8 14.8L12 23L9.2 14.8L1 12L9.2 9.2L12 1Z" />
          </svg>
          <span>
            Munni <span className="text-cyan-400">AI</span>
          </span>
        </button>

        <nav
          aria-label="প্রধান নেভিগেশন"
          className="hidden md:flex items-center gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-md px-1.5 ${
                  isActive
                    ? 'text-cyan-300'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-1 -bottom-[11px] h-0.5 bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.7)]" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onTogglePause}
            aria-pressed={isPaused}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              isPaused
                ? 'border-amber-500/45 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                : 'border-cyan-500/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20 shadow-[0_0_14px_rgba(6,182,212,0.18)]'
            }`}
          >
            {isPaused ? (
              <>
                <PauseCircle className="h-4 w-4 text-amber-300" />
                <span>বিরতিতে আছে</span>
              </>
            ) : (
              <>
                <Power className="h-4 w-4 text-cyan-300" />
                <span>সক্রিয়</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
