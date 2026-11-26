import React, { useEffect, useState } from 'react';
import {
  AppWindow,
  BatteryCharging,
  BellRing,
  Bluetooth,
  Camera,
  Check,
  Clipboard,
  Copy,
  Cpu,
  Download,
  Flashlight,
  FolderSearch,
  Globe,
  HardDrive,
  History,
  Lock,
  PauseCircle,
  Play,
  Plus,
  Power,
  ShieldAlert,
  ShieldCheck,
  Signal,
  Smartphone,
  Sparkles,
  Sun,
  Terminal,
  Trash2,
  Video,
  Volume2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  ANDROID_CONTROLS,
  AndroidControlSpec,
  TERMUX_COMPANION_SCRIPT,
} from '../data/phase2Modules';
import {
  ActivityLogEntry,
  AutomationRule,
  CustomSkill,
  MunniSettings,
  SupportedAiModel,
} from '../types/munni';
import { formatBengaliTime } from '../utils/storage';

interface ControlsAndLogViewProps {
  settings: MunniSettings;
  onUpdateSettings: (patch: Partial<MunniSettings>) => void;
  onTogglePause: () => void;
  activityLog: ActivityLogEntry[];
  onClearLog: () => void;
  onLogActivity: (
    type: ActivityLogEntry['type'],
    summary: string,
    detail?: string
  ) => void;
  automations: AutomationRule[];
  onRunAutomation: (rule: AutomationRule) => Promise<void>;
  onToggleAutomation: (id: string) => void;
  onAddAutomation: (name: string, description: string, steps: string[]) => void;
  onDeleteAutomation: (id: string) => void;
  customSkills: CustomSkill[];
  onAddSkill: (name: string, description: string, instruction: string) => void;
  onToggleSkill: (id: string) => void;
  onDeleteSkill: (id: string) => void;
  onExecuteAndroidCommand: (
    titleBn: string,
    shellCommand: string
  ) => Promise<{ executedOnBridge: boolean; output: string }>;
}

const CONTROL_ICONS: Record<AndroidControlSpec['iconKey'], typeof Flashlight> = {
  lock: Lock,
  flashlight: Flashlight,
  camera: Camera,
  screenshot: Camera,
  screenrecord: Video,
  volume: Volume2,
  brightness: Sun,
  wifi: Wifi,
  bluetooth: Bluetooth,
  mobiledata: Signal,
  location: Globe,
  apps: AppWindow,
  notifications: BellRing,
  clipboard: Clipboard,
  files: FolderSearch,
  power: Power,
};

export function ControlsAndLogView({
  settings,
  onUpdateSettings,
  onTogglePause,
  activityLog,
  onClearLog,
  onLogActivity,
  automations,
  onRunAutomation,
  onToggleAutomation,
  onAddAutomation,
  onDeleteAutomation,
  customSkills,
  onAddSkill,
  onToggleSkill,
  onDeleteSkill,
  onExecuteAndroidCommand,
}: ControlsAndLogViewProps) {
  const [catFilter, setCatFilter] = useState<
    'all' | AndroidControlSpec['category']
  >('all');
  const [pendingConfirm, setPendingConfirm] = useState<{
    spec: AndroidControlSpec;
    command: string;
    label: string;
  } | null>(null);
  const [cmdResult, setCmdResult] = useState<string | null>(null);
  const [bridgeStatus, setBridgeStatus] = useState<string | null>(null);
  const [showBridgeScript, setShowBridgeScript] = useState(false);

  // Live Device Browser Telemetry
  const [batteryText, setBatteryText] = useState('সমর্থিত নয় / চেক করা হচ্ছে');
  const [storageText, setStorageText] = useState('চেক করা হচ্ছে…');
  const [onlineText, setOnlineText] = useState(
    typeof navigator !== 'undefined' && navigator.onLine
      ? 'অনলাইন সংযুক্ত'
      : 'অফলাইন'
  );
  const [clipboardPreview, setClipboardPreview] = useState<string | null>(null);

  // New Automation / Skill forms
  const [newAutoName, setNewAutoName] = useState('');
  const [newAutoSteps, setNewAutoSteps] = useState('');
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillInst, setNewSkillInst] = useState('');

  useEffect(() => {
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{
        level: number;
        charging: boolean;
      }>;
    };

    if (typeof nav.getBattery === 'function') {
      nav
        .getBattery()
        .then((bat) => {
          const pct = Math.round(bat.level * 100);
          setBatteryText(`${pct}% (${bat.charging ? 'চার্জ হচ্ছে' : 'ডিসচার্জ'})`);
        })
        .catch(() => {
          setBatteryText('পাওয়া যায়নি');
        });
    } else {
      setBatteryText('ব্রাউজার অনুমোদিত নয় (Termux-এ দৃশ্যমান)');
    }

    if (navigator.storage && typeof navigator.storage.estimate === 'function') {
      navigator.storage
        .estimate()
        .then((est) => {
          const usedMb = ((est.usage ?? 0) / (1024 * 1024)).toFixed(1);
          const quotaMb = ((est.quota ?? 0) / (1024 * 1024)).toFixed(0);
          setStorageText(`${usedMb} MB ব্যবহৃত / ${quotaMb} MB`);
        })
        .catch(() => setStorageText('পাওয়া যায়নি'));
    }

    const syncOnline = () =>
      setOnlineText(navigator.onLine ? 'অনলাইন সংযুক্ত' : 'অফলাইন');
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);
    return () => {
      window.removeEventListener('online', syncOnline);
      window.removeEventListener('offline', syncOnline);
    };
  }, []);

  const filteredControls = ANDROID_CONTROLS.filter((c) =>
    catFilter === 'all' ? true : c.category === catFilter
  );

  const runControlSafely = async (
    spec: AndroidControlSpec,
    command: string,
    actionLabel: string
  ) => {
    if (settings.isPaused) return;
    if (spec.risk === 'confirm') {
      setPendingConfirm({ spec, command, label: actionLabel });
      return;
    }
    const res = await onExecuteAndroidCommand(
      `${spec.titleBn} (${actionLabel})`,
      command
    );
    setCmdResult(res.output);
  };

  const confirmAndRun = async () => {
    if (!pendingConfirm) return;
    const { spec, command, label } = pendingConfirm;
    setPendingConfirm(null);
    const res = await onExecuteAndroidCommand(
      `${spec.titleBn} (${label})`,
      command
    );
    setCmdResult(res.output);
  };

  const handleTestBridge = async () => {
    if (!settings.termuxBridgeUrl.trim()) {
      setBridgeStatus('প্রথমে Termux Bridge URL লিখো জান (যেমন: http://127.0.0.1:8765)।');
      return;
    }
    try {
      const url = settings.termuxBridgeUrl.trim().replace(/\/$/, '');
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setBridgeStatus('জান, Rooted Android Termux Bridge সংযুক্ত হয়েছে!');
      onLogActivity('android_cmd', 'Termux Root Bridge পরীক্ষা সফল', url);
    } catch {
      setBridgeStatus(
        'ব্রিজটি এখন রিচ করা যাচ্ছে না। ফোনে Termux খুলে munni_bridge.py চালু করে আবার চেষ্টা করো জান।'
      );
    }
  };

  const handleDownloadBridgeScript = () => {
    const blob = new Blob([TERMUX_COMPANION_SCRIPT], { type: 'text/x-python' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'munni_bridge.py';
    a.click();
    URL.revokeObjectURL(url);
    onLogActivity('android_cmd', 'Termux Root Bridge স্ক্রিপ্ট ডাউনলোড হয়েছে');
  };

  const handleReadClipboard = async () => {
    try {
      const txt = await navigator.clipboard.readText();
      setClipboardPreview(txt || '(ক্লিপবোর্ড খালি)');
      onLogActivity('security', 'অনুমতিসহ ক্লিপবোর্ড পড়া হয়েছে');
    } catch {
      setClipboardPreview('ব্রাউজার ক্লিপবোর্ড পড়ার অনুমতি দেয়নি।');
    }
  };

  return (
    <div className="space-y-8">
      {/* Section 1: Master Kill Switch & Live Device Telemetry */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <section className="lg:col-span-5 rounded-3xl border border-cyan-500/20 bg-[#0a1220] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldAlert
              className={`h-5 w-5 ${settings.isPaused ? 'text-amber-400' : 'text-cyan-400'}`}
            />
            <h1 className="font-display text-xl font-bold text-slate-50">
              মাস্টার কিল সুইচ ও নিরাপত্তা
            </h1>
          </div>

          <p className="text-sm leading-relaxed text-slate-300">
            জান, জরুরি অবস্থায় এক ক্লিকে মুন্নির ভয়েস, এআই, অটোমেশন ও রুট অ্যাক্সেস তাৎক্ষণিকভাবে বন্ধ করতে পারো।
          </p>

          <div
            className={`rounded-2xl border p-4 ${
              settings.isPaused
                ? 'border-amber-500/35 bg-amber-500/10'
                : 'border-cyan-500/25 bg-cyan-500/10'
            }`}
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-100">
                  {settings.isPaused ? 'অবস্থা: বিরতিতে আছে' : 'অবস্থা: সম্পূর্ণ সক্রিয়'}
                </p>
                <p className="mt-0.5 text-xs text-slate-300">
                  {settings.isPaused
                    ? 'সব AI, ভয়েস ও রুট কমান্ড বন্ধ।'
                    : 'সুরক্ষিত অনুমতি ও নিশ্চিতকরণ মোড চালু।'}
                </p>
              </div>
              <button
                type="button"
                onClick={onTogglePause}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  settings.isPaused
                    ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                    : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                }`}
              >
                {settings.isPaused ? (
                  <>
                    <Power className="h-4 w-4" />
                    <span>সক্রিয় করো</span>
                  </>
                ) : (
                  <>
                    <PauseCircle className="h-4 w-4" />
                    <span>Kill Switch</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Live Browser / Device Telemetry */}
          <div className="grid grid-cols-1 gap-2.5 pt-1 text-xs">
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#060b14] px-3.5 py-2.5">
              <span className="inline-flex items-center gap-2 text-slate-400">
                <BatteryCharging className="h-4 w-4 text-emerald-400" />
                <span>ব্যাটারি অবস্থা</span>
              </span>
              <span className="font-mono text-slate-200">{batteryText}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#060b14] px-3.5 py-2.5">
              <span className="inline-flex items-center gap-2 text-slate-400">
                <HardDrive className="h-4 w-4 text-sky-400" />
                <span>স্টোরেজ কোটা</span>
              </span>
              <span className="font-mono text-slate-200">{storageText}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#060b14] px-3.5 py-2.5">
              <span className="inline-flex items-center gap-2 text-slate-400">
                <Wifi className="h-4 w-4 text-cyan-400" />
                <span>নেটওয়ার্ক</span>
              </span>
              <span className="font-mono text-slate-200">{onlineText}</span>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#060b14] px-3.5 py-2">
              <span className="inline-flex items-center gap-2 text-slate-400">
                <Clipboard className="h-4 w-4 text-indigo-400" />
                <span>ক্লিপবোর্ড</span>
              </span>
              <button
                type="button"
                onClick={() => void handleReadClipboard()}
                className="text-xs font-medium text-cyan-300 hover:text-cyan-200"
              >
                অনুমতি দিয়ে পড়ো
              </button>
            </div>
            {clipboardPreview !== null && (
              <div className="rounded-xl border border-slate-800 bg-[#060b14] p-2.5 text-xs text-slate-300 break-words">
                ক্লিপবোর্ড: {clipboardPreview}
              </div>
            )}
          </div>
        </section>

        {/* AI Brain Model, Web Search, Offline Mode & Wake Word */}
        <section className="lg:col-span-7 rounded-3xl border border-slate-800/90 bg-[#0a1220] p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <Cpu className="h-5 w-5 text-cyan-400" />
            <h2 className="font-display text-lg font-semibold text-slate-100">
              AI ব্রেইন, মডেল ও অনলাইন/অফলাইন নিয়ন্ত্রণ
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-800 bg-[#060b14] p-4 space-y-2">
              <label className="block text-xs font-medium text-slate-300">
                Gemini AI মডেল নির্বাচন
              </label>
              <select
                value={settings.aiModel}
                onChange={(e) =>
                  onUpdateSettings({
                    aiModel: e.target.value as SupportedAiModel,
                  })
                }
                className="w-full rounded-xl border border-slate-700 bg-[#0a1220] px-3 py-2.5 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              >
                <option value="gemini-4-hydrogen">
                  Gemini 4 Hydrogen (ডিফল্ট, সুপার ফাস্ট ও স্মার্ট)
                </option>
                <option value="gemini-3.8-flash">
                  Gemini 3.8 Flash (স্থায়ী ও নির্ভরযোগ্য)
                </option>
                <option value="gemini-3.1-flash-lite">
                  Gemini 3.1 Flash Lite (হালকা ও দ্রুত)
                </option>
              </select>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#060b14] p-4 space-y-2">
              <label className="block text-xs font-medium text-slate-300">
                Wake Word (কথায় সাড়া দেওয়ার শব্দ)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={settings.wakeWordPhrase}
                  onChange={(e) =>
                    onUpdateSettings({ wakeWordPhrase: e.target.value })
                  }
                  placeholder="মুন্নি"
                  className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-[#0a1220] px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      wakeWordEnabled: !settings.wakeWordEnabled,
                    })
                  }
                  className={`min-h-[36px] rounded-xl px-3 text-xs font-semibold whitespace-nowrap ${
                    settings.wakeWordEnabled
                      ? 'bg-cyan-500 text-slate-950'
                      : 'border border-slate-700 bg-[#0a1220] text-slate-300'
                  }`}
                >
                  {settings.wakeWordEnabled ? 'চালু' : 'বন্ধ'}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  webSearchEnabled: !settings.webSearchEnabled,
                })
              }
              className={`flex items-center justify-between rounded-2xl border p-4 text-left transition-colors ${
                settings.webSearchEnabled
                  ? 'border-cyan-500/40 bg-cyan-500/10'
                  : 'border-slate-800 bg-[#060b14]'
              }`}
            >
              <div>
                <p className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                  <Globe className="h-4 w-4 text-cyan-300" />
                  <span>লাইভ ইন্টারনেট সার্চ (Google)</span>
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  সাম্প্রতিক খবর, দাম বা তথ্য খুঁজতে ওয়েব গ্রাউন্ডিং।
                </p>
              </div>
              <span className="text-xs font-semibold text-cyan-300">
                {settings.webSearchEnabled ? 'চালু' : 'বন্ধ'}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ offlineMode: !settings.offlineMode })
              }
              className={`flex items-center justify-between rounded-2xl border p-4 text-left transition-colors ${
                settings.offlineMode
                  ? 'border-amber-500/45 bg-amber-500/10'
                  : 'border-slate-800 bg-[#060b14]'
              }`}
            >
              <div>
                <p className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                  <WifiOff className="h-4 w-4 text-amber-300" />
                  <span>অফলাইন লোকাল মোড</span>
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  ইন্টারনেট ছাড়াই স্মৃতি খোঁজা, হিসাব ও টাস্ক পরিচালনা।
                </p>
              </div>
              <span className="text-xs font-semibold text-amber-300">
                {settings.offlineMode ? 'চালু' : 'বন্ধ'}
              </span>
            </button>
          </div>
        </section>
      </div>

      {/* Section 2: Full Rooted Android Mobile Control + Magisk / Termux Bridge */}
      <section className="rounded-3xl border border-cyan-500/20 bg-[#0a1220] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <Smartphone className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display text-xl font-bold text-slate-50">
                Rooted Android কন্ট্রোল ও Magisk/Termux ব্রিজ
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              তোমার Root করা Android ফোনে Termux Bridge চালু থাকলে এখান থেকেই সরাসরি কমান্ড চলবে; আর স্পর্শকাতর কমান্ডের (লক, রিস্টার্ট, ডেটা, ক্যামেরা, ফাইল) আগে অবশ্যই অনুমতি চাইবে।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowBridgeScript((p) => !p)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-700 bg-[#060b14] px-3.5 py-2 text-xs font-medium text-cyan-200 hover:border-cyan-500/40"
            >
              <Terminal className="h-4 w-4" />
              <span>Termux Bridge স্ক্রিপ্ট</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadBridgeScript}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
            >
              <Download className="h-4 w-4" />
              <span>munni_bridge.py ডাউনলোড</span>
            </button>
          </div>
        </div>

        {/* Termux Bridge Connection Config */}
        <div className="rounded-2xl border border-slate-800 bg-[#060b14] p-4 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-center">
            <input
              type="url"
              value={settings.termuxBridgeUrl}
              onChange={(e) =>
                onUpdateSettings({ termuxBridgeUrl: e.target.value })
              }
              placeholder="Termux Bridge URL (যেমন: http://127.0.0.1:8765)"
              className="sm:col-span-5 rounded-xl border border-slate-700 bg-[#0a1220] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
            <input
              type="password"
              value={settings.termuxBridgeToken}
              onChange={(e) =>
                onUpdateSettings({ termuxBridgeToken: e.target.value })
              }
              placeholder="Bridge Auth Token (ঐচ্ছিক)"
              className="sm:col-span-4 rounded-xl border border-slate-700 bg-[#0a1220] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void handleTestBridge()}
              className="sm:col-span-3 min-h-[38px] rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
            >
              সংযোগ পরীক্ষা করো
            </button>
          </div>
          {bridgeStatus && (
            <p className="text-xs text-cyan-300">{bridgeStatus}</p>
          )}
          {showBridgeScript && (
            <div className="relative rounded-xl border border-slate-800 bg-black/50 p-3">
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(TERMUX_COMPANION_SCRIPT);
                  setBridgeStatus('Termux Bridge স্ক্রিপ্ট ক্লিপবোর্ডে কপি হয়েছে!');
                }}
                className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] text-cyan-200 hover:bg-slate-700"
              >
                <Copy className="h-3 w-3" />
                <span>কপি</span>
              </button>
              <pre className="max-h-52 overflow-auto text-[11px] font-mono text-slate-300 pr-16">
                {TERMUX_COMPANION_SCRIPT}
              </pre>
            </div>
          )}
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'সব কন্ট্রোল (১৬)' },
              { id: 'system', label: 'সিস্টেম ও পাওয়ার' },
              { id: 'connectivity', label: 'ওয়াই-ফাই, ব্লুটুথ, ডেটা, GPS' },
              { id: 'media', label: 'ভলিউম, ক্যামেরা ও স্ক্রিন' },
              { id: 'files_apps', label: 'অ্যাপ, ফাইল ও নোটিফিকেশন' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCatFilter(tab.id)}
              className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                catFilter === tab.id
                  ? 'bg-cyan-500 text-slate-950 font-semibold'
                  : 'border border-slate-800 bg-[#060b14] text-slate-300 hover:border-cyan-500/35'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {cmdResult && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-3 text-xs text-cyan-100">
            <span className="font-mono break-all">{cmdResult}</span>
            <button
              type="button"
              onClick={() => setCmdResult(null)}
              className="text-cyan-300 hover:text-white shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filteredControls.map((spec) => {
            const Icon = CONTROL_ICONS[spec.iconKey];
            return (
              <div
                key={spec.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#060b14] p-4 space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-[#0b1322] text-cyan-300">
                      <Icon className="h-4 w-4" />
                    </div>
                    {spec.risk === 'confirm' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>অনুমতি প্রয়োজন</span>
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 font-display text-sm font-semibold text-slate-100">
                    {spec.titleBn}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {spec.summaryBn}
                  </p>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-800/70">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={settings.isPaused}
                      onClick={() =>
                        void runControlSafely(spec, spec.shellCommandOn, 'চালু')
                      }
                      className="flex-1 min-h-[36px] rounded-xl bg-cyan-500/15 border border-cyan-500/35 px-2.5 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-40"
                    >
                      {spec.shellCommandOff ? 'চালু / ON' : 'চালাও'}
                    </button>
                    {spec.shellCommandOff && (
                      <button
                        type="button"
                        disabled={settings.isPaused}
                        onClick={() =>
                          void runControlSafely(
                            spec,
                            spec.shellCommandOff as string,
                            'বন্ধ'
                          )
                        }
                        className="flex-1 min-h-[36px] rounded-xl border border-slate-700 bg-[#0a1220] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-500 disabled:opacity-40"
                      >
                        বন্ধ / OFF
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 3: Automations & Custom Skills */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <section className="lg:col-span-6 rounded-3xl border border-slate-800/90 bg-[#0a1220] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Play className="h-5 w-5 text-cyan-400" />
            <h2 className="font-display text-lg font-semibold text-slate-100">
              মাল্টি-স্টেপ অটোমেশন ও রুটিন
            </h2>
          </div>

          <div className="space-y-3">
            {automations.map((rule) => (
              <div
                key={rule.id}
                className="rounded-2xl border border-slate-800 bg-[#060b14] p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100">
                      {rule.name}
                    </h3>
                    <p className="text-xs text-slate-400">{rule.description}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={settings.isPaused}
                      onClick={() => void onRunAutomation(rule)}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-cyan-500 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-40"
                    >
                      <Play className="h-3 w-3" />
                      <span>চালাও</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleAutomation(rule.id)}
                      className="text-xs text-slate-400 hover:text-cyan-300"
                    >
                      {rule.enabled ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAutomation(rule.id)}
                      aria-label="মুছো"
                      className="text-slate-500 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="text-[11px] font-mono text-slate-400 space-y-0.5">
                  {rule.steps.map((st, idx) => (
                    <div key={idx}>
                      {idx + 1}. {st}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newAutoName.trim() || !newAutoSteps.trim()) return;
              onAddAutomation(
                newAutoName.trim(),
                'কাস্টম মাল্টি-স্টেপ অটোমেশন',
                newAutoSteps
                  .split('\n')
                  .map((s) => s.trim())
                  .filter(Boolean)
              );
              setNewAutoName('');
              setNewAutoSteps('');
            }}
            className="rounded-2xl border border-slate-800 bg-[#060b14] p-4 space-y-2.5"
          >
            <p className="text-xs font-semibold text-slate-300">
              নতুন অটোমেশন যোগ করো
            </p>
            <input
              type="text"
              value={newAutoName}
              onChange={(e) => setNewAutoName(e.target.value)}
              placeholder="অটোমেশনের নাম (যেমন: কাজের ফোকাস মোড)"
              className="w-full rounded-xl border border-slate-700 bg-[#0a1220] px-3 py-2 text-xs text-slate-100"
            />
            <textarea
              rows={2}
              value={newAutoSteps}
              onChange={(e) => setNewAutoSteps(e.target.value)}
              placeholder="প্রতি লাইনে একটি করে ধাপ বা কমান্ড লিখো…"
              className="w-full rounded-xl border border-slate-700 bg-[#0a1220] px-3 py-2 text-xs text-slate-100"
            />
            <button
              type="submit"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-slate-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>অটোমেশন সেভ করো</span>
            </button>
          </form>
        </section>

        {/* Custom Skills / Plugins + Activity & Safety Log */}
        <div className="lg:col-span-6 space-y-6">
          <section className="rounded-3xl border border-slate-800/90 bg-[#0a1220] p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-5 w-5 text-teal-400" />
              <h2 className="font-display text-lg font-semibold text-slate-100">
                কাস্টম স্কিল ও প্লাগইন
              </h2>
            </div>

            <div className="space-y-2.5">
              {customSkills.map((skill) => (
                <div
                  key={skill.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-slate-800 bg-[#060b14] p-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-100">
                      {skill.name}
                    </p>
                    <p className="text-xs text-slate-400">{skill.description}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleSkill(skill.id)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        skill.enabled
                          ? 'bg-cyan-500/20 text-cyan-200'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {skill.enabled ? 'চালু' : 'বন্ধ'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSkill(skill.id)}
                      aria-label="স্কিল মুছো"
                      className="text-slate-500 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newSkillName.trim() || !newSkillInst.trim()) return;
                onAddSkill(
                  newSkillName.trim(),
                  newSkillInst.trim().slice(0, 70),
                  newSkillInst.trim()
                );
                setNewSkillName('');
                setNewSkillInst('');
              }}
              className="rounded-2xl border border-slate-800 bg-[#060b14] p-4 space-y-2.5"
            >
              <input
                type="text"
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                placeholder="নতুন স্কিলের নাম (যেমন: জিম ও ডায়েট কোচ)"
                className="w-full rounded-xl border border-slate-700 bg-[#0a1220] px-3 py-2 text-xs text-slate-100"
              />
              <textarea
                rows={2}
                value={newSkillInst}
                onChange={(e) => setNewSkillInst(e.target.value)}
                placeholder="মুন্নি কীভাবে কাজ করবে তার নির্দেশনা…"
                className="w-full rounded-xl border border-slate-700 bg-[#0a1220] px-3 py-2 text-xs text-slate-100"
              />
              <button
                type="submit"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-teal-200 hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>নতুন স্কিল যুক্ত করো</span>
              </button>
            </form>
          </section>

          {/* Activity & Safety Log */}
          <section className="rounded-3xl border border-slate-800/90 bg-[#0a1220] p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-2.5">
                <History className="h-5 w-5 text-sky-400" />
                <h2 className="font-display text-lg font-semibold text-slate-100">
                  অ্যাক্টিভিটি ও সেফটি অডিট লগ
                </h2>
              </div>

              {activityLog.length > 0 && (
                <button
                  type="button"
                  onClick={onClearLog}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-800 bg-[#060b14] px-3 py-1.5 text-xs text-slate-400 hover:border-rose-500/35 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>পরিষ্কার</span>
                </button>
              )}
            </div>

            {activityLog.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">
                এখনো কোনো অ্যাক্টিভিটি রেকর্ড নেই জান।
              </p>
            ) : (
              <div className="max-h-64 overflow-y-auto divide-y divide-slate-800/70 pr-1">
                {activityLog.map((entry) => (
                  <div
                    key={entry.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-medium text-slate-100">
                        {entry.summary}
                      </p>
                      {entry.detail && (
                        <p className="mt-0.5 text-xs text-slate-400 truncate">
                          {entry.detail}
                        </p>
                      )}
                    </div>
                    <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                      {formatBengaliTime(entry.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Confirmation Gate Modal for Sensitive Root / Mobile Actions */}
      {pendingConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="নিরাপত্তা নিশ্চিতকরণ"
        >
          <div className="w-full max-w-md rounded-2xl border border-amber-500/35 bg-[#0b1322] p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5 text-amber-300">
              <ShieldAlert className="h-5 w-5 shrink-0" />
              <h3 className="font-display text-lg font-semibold">
                গুরুত্বপূর্ণ কাজের আগে নিশ্চিতকরণ
              </h3>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">
              {pendingConfirm.spec.confirmPromptBn ||
                `জান, তুমি কি "${pendingConfirm.spec.titleBn} (${pendingConfirm.label})" চালাতে নিশ্চিত?`}
            </p>
            <div className="rounded-xl border border-slate-800 bg-[#060b14] p-3 font-mono text-xs text-cyan-200 break-all">
              {pendingConfirm.command}
            </div>
            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setPendingConfirm(null)}
                className="min-h-[42px] rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => void confirmAndRun()}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300"
              >
                <Check className="h-4 w-4" />
                <span>হ্যাঁ, নিশ্চিত করছি</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
