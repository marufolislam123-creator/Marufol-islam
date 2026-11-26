import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Loader2,
  Music,
  Pause,
  Play,
  StickyNote,
  Upload,
  Volume2,
  X,
} from 'lucide-react';

interface QuickNoteModalProps {
  open: boolean;
  isPaused: boolean;
  onClose: () => void;
  onSaveNote: (title: string, content: string) => void;
}

export function QuickNoteModal({
  open,
  isPaused,
  onClose,
  onSaveNote,
}: QuickNoteModalProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isPaused || !content.trim()) return;
    onSaveNote(
      title.trim() || 'আজকের ডায়েরি নোট',
      content.trim()
    );
    setTitle('');
    setContent('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="দ্রুত নোট ও ডায়েরি"
    >
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl border border-cyan-500/20 bg-[#0b1322] p-6 shadow-2xl">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-700 sm:hidden" />
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <StickyNote className="h-5 w-5 text-cyan-400" />
            <h2 className="font-display text-lg font-semibold text-slate-100">
              নোট ও ডায়েরি
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করো"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-1 text-sm text-slate-400">
          জান, মনের কথা বা কাজের নোট লিখে রাখো — আমি স্থায়ীভাবে স্মৃতিতে রেখে দেব।
        </p>

        {isPaused && (
          <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
            কিল সুইচ চালু থাকায় নতুন নোট সেভ করা এখন বিরতিতে আছে।
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              শিরোনাম
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="যেমন: আজকের ভাবনা বা জরুরি তালিকা"
              disabled={isPaused}
              className="w-full rounded-xl border border-slate-700/80 bg-[#060b14] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none disabled:opacity-50"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              বিস্তারিত লিখো জান
            </label>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="বলো জান, কী লিখে রাখতে চাও?"
              disabled={isPaused}
              required
              className="w-full rounded-xl border border-slate-700/80 bg-[#060b14] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none disabled:opacity-50"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={isPaused || !content.trim()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Check className="h-4 w-4" />
              <span>স্মৃতিতে সেভ করো</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface MusicPlayerModalProps {
  open: boolean;
  onClose: () => void;
}

type TrackId = 'pad' | 'rain' | 'focus';

const TRACKS: Array<{ id: TrackId; titleBn: string; subtitleBn: string }> = [
  {
    id: 'pad',
    titleBn: 'রাতের শান্ত সুর',
    subtitleBn: 'নরম অ্যাম্বিয়েন্ট হারমনি · বিশ্রামের জন্য',
  },
  {
    id: 'rain',
    titleBn: 'হালকা বৃষ্টির আবহ',
    subtitleBn: 'মৃদু হোয়াইট-রেন ফিল্টার · মনোযোগের জন্য',
  },
  {
    id: 'focus',
    titleBn: 'ডিপ ফোকাস ওয়েভ',
    subtitleBn: '৪৩২Hz শান্ত কম্পন · কাজের সময়',
  },
];

export function MusicPlayerModal({ open, onClose }: MusicPlayerModalProps) {
  const [selectedTrack, setSelectedTrack] = useState<TrackId>('pad');
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.35);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const stopNodesRef = useRef<(() => void) | null>(null);

  const stopAudio = () => {
    if (stopNodesRef.current) {
      stopNodesRef.current();
      stopNodesRef.current = null;
    }
    setIsPlaying(false);
  };

  const startTrack = (track: TrackId) => {
    stopAudio();
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextCtor) return;

    const ctx = audioCtxRef.current ?? new AudioContextCtor();
    audioCtxRef.current = ctx;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const masterGain = ctx.createGain();
    masterGain.gain.value = volume * 0.3;
    masterGain.connect(ctx.destination);
    masterGainRef.current = masterGain;

    if (track === 'rain') {
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i += 1) {
        output[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 650;

      noise.connect(filter);
      filter.connect(masterGain);
      noise.start();

      stopNodesRef.current = () => {
        try {
          noise.stop();
          noise.disconnect();
        } catch {
          // Ignore
        }
      };
    } else {
      const freqs = track === 'pad' ? [174.61, 220, 261.63] : [216, 432];
      const oscs = freqs.map((freq, idx) => {
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.value = freq;
        oscGain.gain.value = idx === 0 ? 0.45 : 0.2;
        osc.connect(oscGain);
        oscGain.connect(masterGain);
        osc.start();
        return osc;
      });

      stopNodesRef.current = () => {
        oscs.forEach((osc) => {
          try {
            osc.stop();
            osc.disconnect();
          } catch {
            // Ignore
          }
        });
      };
    }

    setIsPlaying(true);
  };

  useEffect(() => {
    if (masterGainRef.current) {
      masterGainRef.current.gain.value = volume * 0.3;
    }
  }, [volume]);

  useEffect(() => {
    return () => {
      if (stopNodesRef.current) stopNodesRef.current();
    };
  }, []);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="মুন্নির মিউজিক ও রিল্যাক্স সাউন্ড"
    >
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-2xl border border-cyan-500/20 bg-[#0b1322] p-6 shadow-2xl">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-700 sm:hidden" />
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Music className="h-5 w-5 text-cyan-400" />
            <h2 className="font-display text-lg font-semibold text-slate-100">
              শান্ত মিউজিক ও ফোকাস সাউন্ড
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করো"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-1 text-sm text-slate-400">
          জান, কাজ বা বিশ্রামের সময় শান্ত আবহ তৈরি করতে একটা সুর বেছে নাও।
        </p>

        <div className="mt-4 space-y-2.5">
          {TRACKS.map((track) => {
            const active = selectedTrack === track.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => {
                  setSelectedTrack(track.id);
                  if (isPlaying) startTrack(track.id);
                }}
                className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                  active
                    ? 'border-cyan-400/50 bg-cyan-500/10'
                    : 'border-slate-800 bg-[#060b14] hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-100">
                    {track.titleBn}
                  </span>
                  <span className="text-xs text-cyan-300">
                    {active && isPlaying ? 'চলছে' : active ? 'নির্বাচিত' : ''}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">{track.subtitleBn}</p>
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex items-center justify-between gap-4 border-t border-slate-800 pt-4">
          <div className="flex items-center gap-2.5 flex-1">
            <Volume2 className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label="সাউন্ড ভলিউম"
              className="w-full accent-cyan-400"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              if (isPlaying) {
                stopAudio();
              } else {
                startTrack(selectedTrack);
              }
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 whitespace-nowrap shrink-0"
          >
            {isPlaying ? (
              <>
                <Pause className="h-4 w-4" />
                <span>থামাও</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                <span>চালাও</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

interface ScanImageModalProps {
  open: boolean;
  isPaused: boolean;
  onClose: () => void;
  onAnalyzeImage: (
    base64: string,
    mimeType: string,
    previewUrl: string,
    question: string
  ) => Promise<void>;
}

export function ScanImageModal({
  open,
  isPaused,
  onClose,
  onAnalyzeImage,
}: ScanImageModalProps) {
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [base64, setBase64] = useState<string>('');
  const [mimeType, setMimeType] = useState<string>('image/png');
  const [question, setQuestion] = useState(
    'জান, এই ছবিতে কী আছে বা কোনো জরুরি তথ্য থাকলে সংক্ষেপে বুঝিয়ে বলো।'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? '');
      const commaIdx = result.indexOf(',');
      if (commaIdx !== -1) {
        setPreviewUrl(result);
        setBase64(result.slice(commaIdx + 1));
        setMimeType(file.type || 'image/png');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPaused || !base64) return;
    setLoading(true);
    setError('');
    try {
      await onAnalyzeImage(base64, mimeType, previewUrl, question);
      setPreviewUrl('');
      setBase64('');
      onClose();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'ছবি বিশ্লেষণ করতে সমস্যা হয়েছে জান।'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="ছবি ও ডকুমেন্ট স্ক্যান"
    >
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl border border-cyan-500/20 bg-[#0b1322] p-6 shadow-2xl">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-700 sm:hidden" />
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Camera className="h-5 w-5 text-cyan-400" />
            <h2 className="font-display text-lg font-semibold text-slate-100">
              স্মার্ট স্ক্যান ও ছবি বিশ্লেষণ
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করো"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-1 text-sm text-slate-400">
          যেকোনো নোট, রিসিট বা ছবি আপলোড করো — মুন্নি পড়ে ও বুঝিয়ে দেবে।
        </p>

        {isPaused && (
          <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
            কিল সুইচ চালু থাকায় স্ক্যানিং এখন বিরতিতে আছে।
          </div>
        )}

        <form onSubmit={handleAnalyze} className="mt-4 space-y-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-cyan-500/35 bg-[#060b14] p-5 text-center hover:border-cyan-400/60">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="আপলোড করা ছবির প্রিভিউ"
                className="max-h-48 rounded-lg object-contain"
              />
            ) : (
              <>
                <Upload className="h-7 w-7 text-cyan-400" />
                <span className="mt-2 text-sm font-medium text-slate-200">
                  ছবি নির্বাচন করো (PNG, JPG, WEBP)
                </span>
                <span className="mt-0.5 text-xs text-slate-500">
                  আপলোড করার পর চ্যাটে গিয়ে উত্তর দেখতে পাবে
                </span>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              disabled={isPaused || loading}
              className="hidden"
            />
          </label>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              মুন্নিকে কী জানতে চাও?
            </label>
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={isPaused || loading}
              className="w-full rounded-xl border border-slate-700/80 bg-[#060b14] px-3.5 py-2.5 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          {error && (
            <p className="text-sm text-rose-300">{error}</p>
          )}

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={isPaused || !base64 || loading}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>বিশ্লেষণ চলছে…</span>
                </>
              ) : (
                <span>মুন্নিকে দেখাও</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
