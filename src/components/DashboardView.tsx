import React, { useState } from 'react';
import {
  ArrowRight,
  AudioLines,
  Box,
  Brain,
  CalendarDays,
  Cloud,
  CloudSun,
  HeartHandshake,
  MessageCircle,
  Mic,
  MicOff,
  Music,
  RefreshCw,
  ScanLine,
  Send,
  Settings,
  Share2,
  SlidersHorizontal,
  StickyNote,
  UserRound,
  Volume2,
  X,
} from 'lucide-react';
import {
  AppTab,
  ChatMessage,
  MemoryItem,
  MoodId,
  OrbStatus,
  WeatherInfo,
} from '../types/munni';
import {
  CATEGORY_META,
  MOOD_OPTIONS,
  formatBengaliDate,
  formatBengaliTime,
  getWarmBengaliGreeting,
} from '../utils/storage';
import { VoiceOrb } from './VoiceOrb';

const HOLOGRAM_AVATAR_URL =
  '/src/assets/images/munni_hologram_avatar_1795675508522.jpg';
const VISUAL_HUB_CITY_URL =
  '/src/assets/images/munni_visual_hub_city_1795675508624.jpg';

const WAVE_BAR_HEIGHTS = [
  28, 46, 72, 38, 86, 54, 96, 64, 42, 88, 52, 76, 36, 66, 92, 48, 70, 40, 60, 30,
];

interface DashboardViewProps {
  isPaused: boolean;
  orbStatus: OrbStatus;
  speechSupported: boolean;
  handsFreeVoiceMode: boolean;
  isLoadingVoice?: boolean;
  voiceStatusMessage?: string | null;
  activeVoiceName: string;
  availableFemaleVoices?: Array<{ voiceURI: string; name: string }>;
  selectedVoiceURI?: string;
  onSelectVoice?: (voiceURI: string) => void;
  onToggleHandsFree: () => void;
  onOrbClick: () => void;
  onStopSpeaking?: () => void;
  onReplayVoice?: (text: string) => void;
  weather: WeatherInfo | null;
  weatherLoading: boolean;
  onRefreshWeather: () => void;
  mood: MoodId;
  onChangeMood: (mood: MoodId) => void;
  memories: MemoryItem[];
  pendingTasksCount: number;
  financeBalance: number;
  recentMessages: ChatMessage[];
  onQuickSend: (text: string) => Promise<void>;
  onNavigate: (tab: AppTab) => void;
  onOpenMusic: () => void;
  onOpenNote: () => void;
  onOpenScan: () => void;
}

export function DashboardView({
  isPaused,
  orbStatus,
  speechSupported,
  handsFreeVoiceMode,
  isLoadingVoice = false,
  voiceStatusMessage = null,
  activeVoiceName,
  availableFemaleVoices = [],
  selectedVoiceURI = 'Aoede',
  onSelectVoice,
  onToggleHandsFree,
  onOrbClick,
  onStopSpeaking,
  onReplayVoice,
  weather,
  weatherLoading,
  onRefreshWeather,
  mood,
  onChangeMood,
  memories,
  pendingTasksCount,
  financeBalance,
  recentMessages,
  onQuickSend,
  onNavigate,
  onOpenMusic,
  onOpenNote,
  onOpenScan,
}: DashboardViewProps) {
  const [quickPrompt, setQuickPrompt] = useState('');
  const [sending, setSending] = useState(false);
  const [stageMode, setStageMode] = useState<'new' | 'classic'>('new');
  const [showCharacterPanel, setShowCharacterPanel] = useState(false);
  const [hologramImgError, setHologramImgError] = useState(false);
  const [cityImgError, setCityImgError] = useState(false);

  const now = new Date();
  const greeting = getWarmBengaliGreeting(now);
  const { dayName, fullDate, isoDate } = formatBengaliDate(now);
  const plansCount = memories.filter(
    (m) => m.category === 'plan' || m.category === 'routine'
  ).length;
  const activeMoodObj =
    MOOD_OPTIONS.find((m) => m.id === mood) ?? MOOD_OPTIONS[1];
  const lastAssistantMsg = [...recentMessages]
    .reverse()
    .find((m) => m.role === 'assistant');

  const isListening = orbStatus === 'listening';
  const isThinking = orbStatus === 'thinking';
  const isSpeaking = orbStatus === 'speaking';
  const isChannelActive = isListening || isThinking || isSpeaking || isLoadingVoice;

  const channelCaption = isPaused
    ? 'সিস্টেম বিরতিতে আছে…'
    : isListening
    ? 'জান, আমি শুনছি…'
    : isThinking
    ? 'জান, একটু ভাবছি…'
    : isLoadingVoice
    ? 'কণ্ঠ লোড হচ্ছে...'
    : isSpeaking
    ? 'মুন্নি কথা বলছে…'
    : 'ভয়েস চ্যানেল প্রস্তুত…';

  const systemStatusHeading = isPaused
    ? 'সিস্টেম বিরতিতে'
    : isListening
    ? 'ভয়েস শুনছি'
    : isThinking
    ? 'চিন্তা করছি'
    : isLoadingVoice
    ? 'কণ্ঠ প্রস্তুত হচ্ছে'
    : isSpeaking
    ? 'মুন্নি বলছে'
    : 'সিস্টেম প্রস্তুত';

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = quickPrompt.trim();
    if (!text || isPaused || sending) return;
    setSending(true);
    setQuickPrompt('');
    try {
      await onQuickSend(text);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Main Holographic Assistant Cockpit (Reference Layout + Desktop Expansion) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left/Center Main Stage (8 cols on desktop) */}
        <div className="lg:col-span-8 space-y-4">
          {/* Row 1: Connected Vertical Rail + Central Holographic Stage */}
          <div className="flex items-stretch gap-3 sm:gap-4">
            {/* Vertical Connected Module Rail */}
            <div className="relative flex flex-col justify-between py-1 shrink-0">
              {/* Vertical glowing circuit line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-8 bottom-8 w-px -translate-x-1/2 bg-gradient-to-b from-sky-400/70 via-emerald-400/50 to-slate-500/40"
              />

              <button
                type="button"
                onClick={() => onNavigate('memories')}
                className="relative z-10 flex h-[74px] w-[72px] sm:h-[82px] sm:w-[84px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-sky-400/60 bg-[#050d1a] text-sky-300 shadow-[0_0_18px_rgba(56,189,248,0.22)] transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <Brain className="h-6 w-6 text-sky-300" />
                <span className="text-[11px] font-semibold tracking-wide text-sky-100 whitespace-nowrap">
                  স্মৃতি
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('life')}
                className="relative z-10 flex h-[74px] w-[72px] sm:h-[82px] sm:w-[84px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-emerald-400/60 bg-[#050f14] text-emerald-300 shadow-[0_0_18px_rgba(52,211,153,0.2)] transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <Box className="h-6 w-6 text-emerald-300" />
                <span className="text-[11px] font-semibold tracking-wide text-emerald-100 whitespace-nowrap">
                  জীবনযাপন
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowCharacterPanel((prev) => !prev)}
                aria-expanded={showCharacterPanel}
                className={`relative z-10 flex h-[74px] w-[72px] sm:h-[82px] sm:w-[84px] flex-col items-center justify-center gap-1.5 rounded-2xl border bg-[#12070d] transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 ${
                  showCharacterPanel
                    ? 'border-rose-300 text-rose-200 shadow-[0_0_24px_rgba(251,113,133,0.35)]'
                    : 'border-rose-400/60 text-rose-300 shadow-[0_0_18px_rgba(251,113,133,0.2)]'
                }`}
              >
                <UserRound className="h-6 w-6 text-rose-300" />
                <span className="text-[11px] font-semibold tracking-wide text-rose-100 whitespace-nowrap">
                  চরিত্র
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('controls')}
                className="relative z-10 flex h-[74px] w-[72px] sm:h-[82px] sm:w-[84px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-600/70 bg-[#080e1a] text-slate-300 shadow-[0_0_14px_rgba(148,163,184,0.12)] transition-transform hover:scale-[1.03] hover:border-cyan-400/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <Settings className="h-6 w-6 text-slate-300" />
                <span className="text-[11px] font-semibold tracking-wide text-slate-200 whitespace-nowrap">
                  সেটিংস
                </span>
              </button>
            </div>

            {/* Holographic Stage Container */}
            <div className="relative flex-1 min-w-0 rounded-3xl border border-cyan-500/25 bg-gradient-to-b from-[#060f1f] via-[#040914] to-[#030712] p-4 sm:p-5 flex flex-col justify-between overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.55)] min-h-[345px] sm:min-h-[385px]">
              {/* Top NEW | CLASSIC Mode Switcher */}
              <div className="relative z-10 flex items-center justify-around border-b border-cyan-500/10 pb-2">
                <button
                  type="button"
                  onClick={() => setStageMode('new')}
                  className={`relative px-4 py-1.5 text-xs sm:text-sm font-semibold tracking-wider transition-colors whitespace-nowrap ${
                    stageMode === 'new'
                      ? 'text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  হলোগ্রাম
                  {stageMode === 'new' && (
                    <span className="absolute inset-x-1 -bottom-[9px] h-0.5 bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.8)]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setStageMode('classic')}
                  className={`relative px-4 py-1.5 text-xs sm:text-sm font-semibold tracking-wider transition-colors whitespace-nowrap ${
                    stageMode === 'classic'
                      ? 'text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  ক্লাসিক অর্ব
                  {stageMode === 'classic' && (
                    <span className="absolute inset-x-1 -bottom-[9px] h-0.5 bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.8)]" />
                  )}
                </button>
              </div>

              {/* Center Hologram or Classic VoiceOrb */}
              <div className="relative flex-1 flex flex-col items-center justify-center py-2">
                {stageMode === 'new' ? (
                  <button
                    type="button"
                    onClick={onOrbClick}
                    disabled={isPaused}
                    aria-label={channelCaption}
                    className={`group relative flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-2xl ${
                      isPaused ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
                    }`}
                  >
                    {/* Subtle cyan floor projection glow */}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute -bottom-2 h-16 w-48 rounded-full blur-xl transition-opacity duration-500 ${
                        isListening || isSpeaking
                          ? 'bg-cyan-400/40 opacity-100'
                          : 'bg-cyan-500/20 opacity-80'
                      }`}
                    />

                    {!hologramImgError ? (
                      <img
                        src={HOLOGRAM_AVATAR_URL}
                        alt="মুন্নি এআই হলোগ্রাম অবতার"
                        referrerPolicy="no-referrer"
                        onError={() => setHologramImgError(true)}
                        className={`relative z-10 h-56 sm:h-64 w-auto object-contain select-none transition-transform duration-300 [mask-image:radial-gradient(ellipse_at_center,black_58%,transparent_98%)] ${
                          isPaused ? '' : 'animate-hologram-float group-hover:scale-[1.02]'
                        }`}
                      />
                    ) : (
                      <div className="relative z-10 flex h-52 w-52 flex-col items-center justify-center rounded-full border border-cyan-500/35 bg-cyan-500/10">
                        <Mic className="h-10 w-10 text-cyan-300" />
                        <span className="mt-2 text-sm font-semibold text-cyan-200">
                          মুন্নি এআই
                        </span>
                      </div>
                    )}
                  </button>
                ) : (
                  <VoiceOrb
                    status={orbStatus}
                    onClick={onOrbClick}
                    speechSupported={speechSupported}
                  />
                )}
              </div>

              {/* Bottom Channel Caption + Circular Stop/Voice Action Button */}
              <div className="relative z-10 flex items-center justify-between gap-3 pt-1">
                <div className="min-w-0 flex-1 text-center pl-10">
                  <p className="text-xs sm:text-sm font-medium text-cyan-300 truncate">
                    {channelCaption}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (isSpeaking && onStopSpeaking) {
                      onStopSpeaking();
                    } else {
                      onOrbClick();
                    }
                  }}
                  disabled={isPaused}
                  aria-label={isSpeaking || isListening ? 'ভয়েস বন্ধ করো' : 'ভয়েস চালু করো'}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-cyan-400/50 bg-[#050d1a]/90 text-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.22)] transition-colors hover:bg-cyan-500/20 disabled:opacity-40"
                >
                  {isSpeaking || isListening ? (
                    <X className="h-4 w-4" />
                  ) : (
                    <Mic className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Optional Character / Voice & Mood Drawer (toggled from left rail 'চরিত্র') */}
          {showCharacterPanel && (
            <div className="rounded-3xl border border-rose-400/30 bg-[#080f1d] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-sm font-semibold text-slate-100">
                    মুন্নির চরিত্র, কণ্ঠ ও মন-মেজাজ
                  </h2>
                  <p className="text-xs text-slate-400">
                    তোমার প্রিয় মেজাজ ও বাংলা নারী কণ্ঠস্বর এখান থেকেই ঠিক করো জান।
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCharacterPanel(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                  aria-label="বন্ধ করো"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <span className="block text-xs font-medium text-slate-300">
                    জানের মন-মেজাজ
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {MOOD_OPTIONS.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => onChangeMood(option.id)}
                        className={`min-h-[34px] rounded-xl px-3 py-1 text-xs font-medium transition-colors ${
                          option.id === mood
                            ? 'bg-cyan-500 text-slate-950 font-semibold'
                            : 'border border-slate-800 bg-[#040914] text-slate-300 hover:border-cyan-500/40'
                        }`}
                      >
                        {option.labelBn}
                      </button>
                    ))}
                  </div>
                </div>

                {availableFemaleVoices.length > 0 && onSelectVoice && (
                  <div className="space-y-2">
                    <span className="block text-xs font-medium text-slate-300">
                      মুন্নির নারী কণ্ঠস্বর
                    </span>
                    <select
                      value={selectedVoiceURI}
                      onChange={(e) => onSelectVoice(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-[#040914] px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                    >
                      {availableFemaleVoices.map((v) => (
                        <option key={v.voiceURI} value={v.voiceURI}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Row 2: Two-Column Visual Hub + Voice Notes / Status */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 items-stretch">
            {/* Left Card: Visual Hub */}
            <div className="rounded-3xl border border-cyan-500/20 bg-[#050c1a] p-4 sm:p-5 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-cyan-300">
                  <Share2 className="h-4 w-4" />
                  <h2 className="font-display text-xs sm:text-sm font-semibold tracking-wider text-cyan-200">
                    ভিজ্যুয়াল হাব
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onOpenScan}
                  className="text-[11px] font-medium text-cyan-300 hover:text-cyan-200"
                >
                  স্ক্যান ও ছবি
                </button>
              </div>

              <div className="relative overflow-hidden rounded-2xl bg-[#030712]">
                {!cityImgError ? (
                  <img
                    src={VISUAL_HUB_CITY_URL}
                    alt="ভবিষ্যতের স্মার্ট শহরের হলোগ্রাফিক ব্লুপ্রিন্ট"
                    referrerPolicy="no-referrer"
                    onError={() => setCityImgError(true)}
                    className="h-32 w-full object-cover [mask-image:radial-gradient(ellipse_at_center,black_65%,transparent_100%)]"
                  />
                ) : (
                  <div className="flex h-32 items-center justify-center text-cyan-400/70">
                    <ScanLine className="h-8 w-8" />
                  </div>
                )}
              </div>

              <div className="space-y-1.5 text-xs">
                <button
                  type="button"
                  disabled={isPaused}
                  onClick={() =>
                    void onQuickSend('জান, আজকের আবহাওয়া ও জরুরি কাজগুলো গুছিয়ে বলো')
                  }
                  className="flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left text-slate-300 hover:bg-cyan-500/10 hover:text-cyan-200 disabled:opacity-40"
                >
                  <span className="text-cyan-400">•</span>
                  <span className="truncate">আজকের কাজ ও আবহাওয়া গুছিয়ে দাও</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('life')}
                  className="flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left text-slate-300 hover:bg-cyan-500/10 hover:text-cyan-200"
                >
                  <span className="text-cyan-400">•</span>
                  <span className="truncate">দৈনন্দিন রিমাইন্ডার ও আয়-ব্যয়ের হিসাব</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenScan}
                  className="flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left text-slate-300 hover:bg-cyan-500/10 hover:text-cyan-200"
                >
                  <span className="text-cyan-400">•</span>
                  <span className="truncate">ছবি, PDF বা কোড স্ক্যান করে বিশ্লেষণ</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('controls')}
                  className="flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left text-slate-300 hover:bg-cyan-500/10 hover:text-cyan-200"
                >
                  <span className="text-cyan-400">•</span>
                  <span className="truncate">রুটেড অ্যান্ড্রয়েড ও অটোমেশন কন্ট্রোল</span>
                </button>
              </div>
            </div>

            {/* Right Card: Voice Notes & System Status */}
            <div className="rounded-3xl border border-cyan-500/20 bg-[#050c1a] p-4 sm:p-5 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-cyan-300">
                  <AudioLines className="h-4 w-4" />
                  <h2 className="font-display text-xs sm:text-sm font-semibold tracking-wider text-cyan-200">
                    ভয়েস ও স্ট্যাটাস
                  </h2>
                </div>
                {lastAssistantMsg && onReplayVoice && (
                  <button
                    type="button"
                    disabled={isPaused}
                    onClick={() => onReplayVoice(lastAssistantMsg.text)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-300 hover:text-cyan-200 disabled:opacity-40"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>শোনো</span>
                  </button>
                )}
              </div>

              <div className="flex flex-col items-center text-center space-y-2 py-1">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/40 bg-cyan-500/10 shadow-[0_0_24px_rgba(34,211,238,0.22)]">
                  <Cloud className="h-6 w-6 text-cyan-300" />
                </div>

                <p
                  className={`text-xs font-bold tracking-wider ${
                    isPaused ? 'text-amber-300' : 'text-emerald-400'
                  }`}
                >
                  {systemStatusHeading}
                </p>

                <p className="text-xs sm:text-sm leading-relaxed text-slate-200 line-clamp-3">
                  {voiceStatusMessage
                    ? voiceStatusMessage
                    : lastAssistantMsg?.text ??
                      'জান কেমন আছো? তোমার ব্যক্তিগত AI সহকারী মুন্নি। আমি কীভাবে সাহায্য করতে পারি?'}
                </p>
              </div>

              {/* Waveform Visualizer + Hands-free toggle */}
              <div className="space-y-2.5">
                <div
                  aria-hidden="true"
                  className="flex h-8 items-center justify-center gap-1 px-2"
                >
                  {WAVE_BAR_HEIGHTS.map((pct, idx) => (
                    <span
                      key={idx}
                      style={{
                        height: `${pct}%`,
                        animationDelay: `${(idx % 6) * 110}ms`,
                      }}
                      className={`w-1 rounded-full transition-opacity ${
                        isChannelActive
                          ? 'bg-cyan-300 animate-wave-bar opacity-95'
                          : 'bg-cyan-500/45 opacity-70'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span className="truncate font-mono" title={activeVoiceName}>
                    কণ্ঠ: {activeVoiceName}
                  </span>
                  {speechSupported && (
                    <button
                      type="button"
                      disabled={isPaused}
                      onClick={onToggleHandsFree}
                      className={`font-semibold whitespace-nowrap ${
                        handsFreeVoiceMode ? 'text-cyan-300' : 'text-slate-300 hover:text-cyan-200'
                      }`}
                    >
                      {handsFreeVoiceMode ? 'লাইভ ভয়েস: চালু' : 'হ্যান্ডস-ফ্রি চালু'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Row 3: Bottom Floating Voice & Text Command Bar */}
          <form onSubmit={handleQuickSubmit}>
            <div className="flex items-center gap-2 rounded-2xl border border-cyan-500/30 bg-[#050c1a] p-2 shadow-[0_0_28px_rgba(6,182,212,0.12)] focus-within:border-cyan-400">
              <input
                type="text"
                value={quickPrompt}
                onChange={(e) => setQuickPrompt(e.target.value)}
                disabled={isPaused || sending}
                placeholder={
                  isPaused
                    ? 'কিল সুইচ চালু আছে…'
                    : 'বলো জান, কী কথা বা কাজ করতে চাও…'
                }
                className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none disabled:opacity-50"
              />

              {speechSupported && (
                <button
                  type="button"
                  onClick={onOrbClick}
                  disabled={isPaused}
                  aria-label={isListening ? 'শোনা বন্ধ করো' : 'ভয়েসে বলো'}
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                    isListening
                      ? 'border-cyan-400 bg-cyan-500/25 text-cyan-200'
                      : 'border-slate-700 bg-[#081224] text-cyan-300 hover:border-cyan-400/50'
                  } disabled:opacity-40`}
                >
                  {isListening ? (
                    <Mic className="h-5 w-5" />
                  ) : (
                    <MicOff className="h-5 w-5 opacity-85" />
                  )}
                </button>
              )}

              <button
                type="submit"
                disabled={isPaused || sending || !quickPrompt.trim()}
                aria-label="পাঠাও"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 text-slate-950 shadow-[0_0_18px_rgba(34,211,238,0.45)] transition-transform hover:scale-105 disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>

        {/* Right Side Column on Desktop: Personal Greeting, Quick Tools & Life Snapshot */}
        <div className="lg:col-span-4 space-y-4">
          {/* Greeting & Quick Actions Panel */}
          <div className="rounded-3xl border border-cyan-500/20 bg-[#050c1a] p-5 space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-cyan-300">
                My Personal AI Assistant · Ultimate Edition
              </p>
              <h1 className="font-display text-xl font-bold text-slate-50 text-balance">
                {isPaused ? 'জান, আমি এখন বিরতিতে আছি' : greeting}
              </h1>
              <p className="text-xs text-slate-400">
                স্থায়ী স্মৃতি ভল্টে {memories.length}টি তথ্য সুরক্ষিত আছে।
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('chat')}
                className="flex min-h-[60px] items-center gap-2.5 rounded-2xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-2.5 text-left transition-colors hover:bg-cyan-500/20"
              >
                <MessageCircle className="h-4 w-4 text-cyan-300 shrink-0" />
                <span className="text-xs font-semibold text-slate-100">পুরো চ্যাট</span>
              </button>

              <button
                type="button"
                onClick={onOpenNote}
                className="flex min-h-[60px] items-center gap-2.5 rounded-2xl border border-slate-800 bg-[#030712] px-3 py-2.5 text-left transition-colors hover:border-cyan-500/35"
              >
                <StickyNote className="h-4 w-4 text-amber-300 shrink-0" />
                <span className="text-xs font-semibold text-slate-100">নোট ও ডায়েরি</span>
              </button>

              <button
                type="button"
                onClick={onOpenMusic}
                className="flex min-h-[60px] items-center gap-2.5 rounded-2xl border border-slate-800 bg-[#030712] px-3 py-2.5 text-left transition-colors hover:border-cyan-500/35"
              >
                <Music className="h-4 w-4 text-teal-300 shrink-0" />
                <span className="text-xs font-semibold text-slate-100">মিউজিক</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('controls')}
                className="flex min-h-[60px] items-center gap-2.5 rounded-2xl border border-slate-800 bg-[#030712] px-3 py-2.5 text-left transition-colors hover:border-cyan-500/35"
              >
                <SlidersHorizontal className="h-4 w-4 text-sky-300 shrink-0" />
                <span className="text-xs font-semibold text-slate-100">অ্যান্ড্রয়েড রুট</span>
              </button>
            </div>
          </div>

          {/* Weather Widget */}
          <div className="rounded-3xl border border-slate-800/90 bg-[#050c1a] p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CloudSun className="h-4 w-4 text-cyan-400" />
                <h2 className="font-display text-sm font-semibold text-slate-100">
                  আবহাওয়া
                </h2>
              </div>
              <button
                type="button"
                onClick={onRefreshWeather}
                aria-label="আবহাওয়া রিফ্রেশ করো"
                className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-cyan-300"
              >
                <RefreshCw
                  className={`h-4 w-4 ${weatherLoading ? 'animate-spin' : ''}`}
                />
              </button>
            </div>

            {weather ? (
              <div className="mt-2.5">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-2xl font-bold text-slate-50 tabular-nums">
                    {weather.temperature}°C
                  </span>
                  <span className="text-xs text-cyan-300">{weather.labelBn}</span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400 font-mono tabular-nums">
                  <span>{weather.city}</span>
                  <span aria-hidden="true">·</span>
                  <span>অনুভূত {weather.feelsLike}°C</span>
                  <span aria-hidden="true">·</span>
                  <span>আর্দ্রতা {weather.humidity}%</span>
                </div>
              </div>
            ) : (
              <p className="mt-2.5 text-xs text-slate-400">
                {weatherLoading
                  ? 'আবহাওয়ার তথ্য আনা হচ্ছে…'
                  : 'আবহাওয়া লোড করতে রিফ্রেশ ট্যাপ করো।'}
              </p>
            )}
          </div>

          {/* Calendar, Tasks & Finance Widget */}
          <div className="rounded-3xl border border-slate-800/90 bg-[#050c1a] p-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-sky-400" />
                <h2 className="font-display text-sm font-semibold text-slate-100">
                  তারিখ ও জীবনযাপন
                </h2>
              </div>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                {isoDate}
              </span>
            </div>
            <p className="text-base font-bold text-slate-100">{dayName}</p>
            <p className="text-xs text-slate-300">{fullDate}</p>
            <div className="pt-1 flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => onNavigate('life')}
                className="font-mono tabular-nums text-cyan-300 hover:underline"
              >
                {pendingTasksCount + plansCount}টি কাজ/রিমাইন্ডার
              </button>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onNavigate('life')}
                className="font-mono tabular-nums text-emerald-300 hover:underline"
              >
                ব্যালেন্স ৳{financeBalance.toLocaleString('bn-BD')}
              </button>
            </div>
          </div>

          {/* Mood Note */}
          <div className="rounded-3xl border border-slate-800/90 bg-[#050c1a] p-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HeartHandshake className="h-4 w-4 text-teal-400" />
                <h2 className="font-display text-sm font-semibold text-slate-100">
                  মন-মেজাজ: {activeMoodObj.labelBn}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCharacterPanel(true)}
                className="text-[11px] text-cyan-300 hover:underline"
              >
                পরিবর্তন
              </button>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              {activeMoodObj.munniNote}
            </p>
          </div>
        </div>
      </section>

      {/* Permanent Memory Vault Preview Strip */}
      <section className="rounded-3xl border border-slate-800/90 bg-[#050c1a] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              মুন্নির স্থায়ী স্মৃতি ভল্ট
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              জান, এখানে সংরক্ষিত তথ্যগুলো মুন্নি সবসময় মনে রাখে — একই প্রশ্ন বারবার করে না।
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('memories')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-cyan-500/30 px-3.5 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/10 whitespace-nowrap shrink-0"
          >
            <span>সব দেখো</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {memories.slice(0, 3).map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-800/80 bg-[#030712] p-4"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                <span className="text-cyan-300 font-medium">
                  {CATEGORY_META[item.category].labelBn}
                </span>
                <span>{item.source === 'auto' ? 'অটো-সেভ' : 'ম্যানুয়াল'}</span>
              </div>
              <h3 className="mt-1.5 text-sm font-semibold text-slate-100 truncate">
                {item.key}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400 line-clamp-2">
                {item.content}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
