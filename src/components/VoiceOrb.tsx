import { Mic, MicOff, Pause } from 'lucide-react';
import { OrbStatus } from '../types/munni';

interface VoiceOrbProps {
  status: OrbStatus;
  onClick: () => void;
  speechSupported: boolean;
}

export function VoiceOrb({
  status,
  onClick,
  speechSupported,
}: VoiceOrbProps) {
  const isPaused = status === 'paused';
  const isListening = status === 'listening';
  const isThinking = status === 'thinking';
  const isSpeaking = status === 'speaking';

  const statusText = isPaused
    ? 'বিরতিতে আছে'
    : isListening
    ? 'জান, আমি শুনছি…'
    : isThinking
    ? 'জান, ভাবছি…'
    : isSpeaking
    ? 'মুন্নি বলছে…'
    : speechSupported
    ? 'ট্যাপ করে বলো জান'
    : 'জান, আমি আছি';

  return (
    <div className="flex flex-col items-center justify-center py-4">
      <button
        type="button"
        onClick={onClick}
        aria-label={statusText}
        className={`group relative flex h-44 w-44 sm:h-48 sm:w-48 items-center justify-center rounded-full transition-transform duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-4 focus-visible:ring-offset-[#060b14] ${
          isPaused ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
        }`}
      >
        {/* Outer atmospheric aura */}
        <span
          className={`pointer-events-none absolute inset-0 rounded-full blur-2xl transition-opacity duration-500 ${
            isPaused
              ? 'bg-amber-500/10 opacity-40'
              : isListening
              ? 'bg-cyan-400/35 opacity-100 animate-orb-listen'
              : 'bg-cyan-500/20 opacity-80 animate-orb-breathe'
          }`}
        />

        {/* Rotating geometric ring 1 */}
        <svg
          viewBox="0 0 200 200"
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 h-full w-full ${
            isPaused ? '' : 'animate-orb-spin'
          }`}
        >
          <defs>
            <linearGradient id="munniRingA" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={isPaused ? '#f59e0b' : '#22d3ee'} stopOpacity="0.85" />
              <stop offset="50%" stopColor={isPaused ? '#d97706' : '#3b82f6'} stopOpacity="0.2" />
              <stop offset="100%" stopColor={isPaused ? '#f59e0b' : '#06b6d4'} stopOpacity="0.7" />
            </linearGradient>
          </defs>
          <circle
            cx="100"
            cy="100"
            r="92"
            fill="none"
            stroke="url(#munniRingA)"
            strokeWidth="1.5"
            strokeDasharray="110 24 45 18"
          />
        </svg>

        {/* Counter-rotating inner ring */}
        <svg
          viewBox="0 0 200 200"
          aria-hidden="true"
          className={`pointer-events-none absolute inset-3 h-[calc(100%-24px)] w-[calc(100%-24px)] ${
            isPaused ? '' : 'animate-orb-spin-reverse'
          }`}
        >
          <circle
            cx="100"
            cy="100"
            r="84"
            fill="none"
            stroke={isPaused ? 'rgba(245,158,11,0.25)' : 'rgba(56,189,248,0.35)'}
            strokeWidth="1.2"
            strokeDasharray="60 30 20 30"
          />
        </svg>

        {/* Core glowing sphere */}
        <span
          className={`relative flex h-28 w-28 sm:h-32 sm:w-32 flex-col items-center justify-center rounded-full border transition-all duration-300 ${
            isPaused
              ? 'border-amber-500/35 bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/40 shadow-[0_0_30px_rgba(245,158,11,0.12)]'
              : isListening
              ? 'border-cyan-300/70 bg-gradient-to-br from-cyan-500/30 via-sky-600/25 to-blue-950/80 shadow-[0_0_55px_rgba(34,211,238,0.45)]'
              : isThinking || isSpeaking
              ? 'border-sky-300/60 bg-gradient-to-br from-sky-500/25 via-cyan-600/20 to-slate-950/90 shadow-[0_0_45px_rgba(56,189,248,0.35)]'
              : 'border-cyan-400/40 bg-gradient-to-br from-cyan-500/20 via-sky-900/30 to-[#0a1324] shadow-[0_0_40px_rgba(6,182,212,0.22)] group-hover:border-cyan-300/60 group-hover:shadow-[0_0_50px_rgba(34,211,238,0.32)]'
          }`}
        >
          {isPaused ? (
            <Pause className="h-7 w-7 text-amber-300" />
          ) : isListening ? (
            <Mic className="h-7 w-7 text-cyan-200" />
          ) : speechSupported ? (
            <Mic className="h-7 w-7 text-cyan-300 transition-transform group-hover:scale-110" />
          ) : (
            <MicOff className="h-6 w-6 text-cyan-300/80" />
          )}
          <span className="mt-1.5 font-display text-xs font-semibold tracking-wide text-slate-100">
            মুন্নি
          </span>
        </span>
      </button>

      <p
        className={`mt-2 text-sm font-medium ${
          isPaused
            ? 'text-amber-300'
            : isListening
            ? 'text-cyan-300'
            : 'text-slate-300'
        }`}
      >
        {statusText}
      </p>
    </div>
  );
}
