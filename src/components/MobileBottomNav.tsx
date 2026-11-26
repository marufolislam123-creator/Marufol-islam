import {
  Brain,
  CalendarCheck2,
  LayoutDashboard,
  MessageCircle,
  SlidersHorizontal,
} from 'lucide-react';
import { AppTab } from '../types/munni';

interface MobileBottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

const ITEMS: Array<{
  id: AppTab;
  label: string;
  Icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'হোম', Icon: LayoutDashboard },
  { id: 'chat', label: 'চ্যাট', Icon: MessageCircle },
  { id: 'memories', label: 'স্মৃতি', Icon: Brain },
  { id: 'life', label: 'জীবনযাপন', Icon: CalendarCheck2 },
  { id: 'controls', label: 'কন্ট্রোল', Icon: SlidersHorizontal },
];

export function MobileBottomNav({
  activeTab,
  onSelectTab,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="মোবাইল নেভিগেশন"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-cyan-500/20 bg-[#030712]/95 backdrop-blur-md md:hidden"
    >
      <div className="grid h-14 grid-cols-5 items-center">
        {ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                isActive ? 'text-cyan-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
