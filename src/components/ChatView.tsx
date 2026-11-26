import React, { useEffect, useRef, useState } from 'react';
import {
  Brain,
  ExternalLink,
  FileText,
  Globe,
  Loader2,
  Mic,
  MicOff,
  Paperclip,
  PauseCircle,
  Send,
  Trash2,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import { ChatAttachment, ChatMessage } from '../types/munni';
import { formatBengaliTime } from '../utils/storage';

interface ChatViewProps {
  messages: ChatMessage[];
  isPaused: boolean;
  isThinking: boolean;
  isListening: boolean;
  isLoadingVoice?: boolean;
  voiceStatusMessage?: string | null;
  speechSupported: boolean;
  voiceReplyEnabled: boolean;
  handsFreeVoiceMode: boolean;
  webSearchEnabled: boolean;
  offlineMode: boolean;
  activeModel: string;
  availableFemaleVoices: Array<{ voiceURI: string; name: string; lang: string }>;
  selectedVoiceURI: string;
  activeVoiceName: string;
  onSelectVoice: (voiceURI: string) => void;
  onToggleVoiceReply: () => void;
  onToggleHandsFree: () => void;
  onToggleWebSearch: () => void;
  onToggleListening: () => void;
  onSendMessage: (
    text: string,
    attachment?: ChatAttachment
  ) => Promise<void>;
  onReplayVoice?: (text: string) => void;
  onClearChat: () => void;
  memoriesCount: number;
  onOpenMemories: () => void;
}

const STARTER_PROMPTS = [
  'জান, আজকের কাজগুলো একটু গুছিয়ে দাও',
  'মনে রেখো, আমি প্রতিদিন সকাল ৭টায় ঘুম থেকে উঠি',
  'আজ ৫০০ টাকা বাজার খরচ হয়েছে, হিসাব লিখে রাখো',
  'ইন্টারনেট সার্চ করে আজকের গুরুত্বপূর্ণ খবর জানাও',
];

export function ChatView({
  messages,
  isPaused,
  isThinking,
  isListening,
  isLoadingVoice = false,
  voiceStatusMessage = null,
  speechSupported,
  voiceReplyEnabled,
  handsFreeVoiceMode,
  webSearchEnabled,
  offlineMode,
  activeModel,
  availableFemaleVoices,
  selectedVoiceURI,
  activeVoiceName,
  onSelectVoice,
  onToggleVoiceReply,
  onToggleHandsFree,
  onToggleWebSearch,
  onToggleListening,
  onSendMessage,
  onReplayVoice,
  onClearChat,
  memoriesCount,
  onOpenMemories,
}: ChatViewProps) {
  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState<ChatAttachment | null>(null);

  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? '');
      const commaIdx = result.indexOf(',');
      if (commaIdx !== -1) {
        const mimeType = file.type || 'application/octet-stream';
        const isImage = mimeType.startsWith('image/');
        setAttachment({
          base64: result.slice(commaIdx + 1),
          mimeType,
          name: file.name,
          previewUrl: isImage ? result : undefined,
          isImage,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPaused || isThinking) return;
    const trimmed = input.trim();
    if (!trimmed && !attachment) return;

    const picked = attachment ?? undefined;
    setInput('');
    setAttachment(null);
    await onSendMessage(trimmed, picked);
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-11rem)] min-h-[520px] max-w-5xl flex-col rounded-3xl border border-cyan-500/20 bg-[#0a1220] shadow-[0_24px_60px_rgba(0,0,0,0.45)] overflow-hidden">
      {/* Chat Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 bg-[#080f1d] px-5 py-3.5">
        <div>
          <h1 className="font-display text-base sm:text-lg font-semibold text-slate-100">
            মুন্নির সাথে কথা বলো
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>
              {isPaused
                ? 'বিরতিতে আছে'
                : isThinking
                ? 'জান, ভাবছি…'
                : isLoadingVoice
                ? 'কণ্ঠ লোড হচ্ছে...'
                : offlineMode
                ? 'অফলাইন লোকাল মোড'
                : 'জান, আমি শুনছি'}
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenMemories}
              className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 font-mono tabular-nums"
            >
              <Brain className="h-3.5 w-3.5" />
              <span>{memoriesCount}টি স্থায়ী স্মৃতি</span>
            </button>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[11px] text-slate-400">
              {offlineMode ? 'Local Brain' : activeModel}
            </span>
            {voiceReplyEnabled && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-slate-300 truncate max-w-[180px]" title={activeVoiceName}>
                  কণ্ঠ: {activeVoiceName}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {availableFemaleVoices.length > 0 && voiceReplyEnabled && (
            <select
              aria-label="মহিলা কণ্ঠস্বর পরিবর্তন করো"
              value={selectedVoiceURI}
              onChange={(e) => onSelectVoice(e.target.value)}
              className="min-h-[40px] max-w-[180px] rounded-xl border border-slate-800 bg-[#060b14] px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none truncate"
            >
              {availableFemaleVoices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={onToggleWebSearch}
            disabled={isPaused || offlineMode}
            aria-pressed={webSearchEnabled && !offlineMode}
            title="ইন্টারনেট সার্চ গ্রাউন্ডিং"
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 ${
              webSearchEnabled && !offlineMode
                ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-800 bg-[#060b14] text-slate-400 hover:text-slate-200'
            }`}
          >
            {offlineMode ? (
              <WifiOff className="h-4 w-4 text-amber-300" />
            ) : (
              <Globe className="h-4 w-4 text-cyan-300" />
            )}
            <span className="hidden sm:inline">ওয়েব সার্চ</span>
          </button>

          {speechSupported && (
            <button
              type="button"
              onClick={onToggleHandsFree}
              disabled={isPaused}
              aria-pressed={handsFreeVoiceMode}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 ${
                handsFreeVoiceMode
                  ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                  : 'border-slate-800 bg-[#060b14] text-slate-400 hover:text-slate-200'
              }`}
            >
              <Mic className={`h-4 w-4 ${handsFreeVoiceMode ? 'text-cyan-300' : ''}`} />
              <span>
                {handsFreeVoiceMode ? 'লাইভ ভয়েস: চালু' : 'হ্যান্ডস-ফ্রি'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleVoiceReply}
            aria-pressed={voiceReplyEnabled}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              voiceReplyEnabled
                ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-800 bg-[#060b14] text-slate-400 hover:text-slate-200'
            }`}
          >
            {voiceReplyEnabled ? (
              <Volume2 className="h-4 w-4 text-cyan-300" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">ভয়েস</span>
          </button>

          <button
            type="button"
            onClick={onClearChat}
            title="চ্যাট ইতিহাস পরিষ্কার করো (স্থায়ী স্মৃতি মুছবে না)"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-800 bg-[#060b14] px-3 py-1.5 text-xs font-medium text-slate-400 hover:border-rose-500/30 hover:text-rose-300 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Kill Switch Banner */}
      {isPaused && (
        <div className="flex items-center gap-2.5 border-b border-amber-500/25 bg-amber-500/10 px-5 py-2.5 text-xs sm:text-sm text-amber-200">
          <PauseCircle className="h-4 w-4 shrink-0 text-amber-300" />
          <span>
            মাস্টার পজ (Kill Switch) চালু আছে — চ্যাট ও নতুন স্মৃতি সংরক্ষণ সাময়িকভাবে বন্ধ।
          </span>
        </div>
      )}

      {/* Voice Loading / Retry Notice Banner */}
      {voiceStatusMessage && (
        <div className="flex items-center justify-between gap-2.5 border-b border-cyan-500/25 bg-cyan-500/10 px-5 py-2 text-xs text-cyan-200">
          <div className="flex items-center gap-2">
            {isLoadingVoice && <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-300" />}
            <span>{voiceStatusMessage}</span>
          </div>
          {!isLoadingVoice && onReplayVoice && (
            <button
              type="button"
              onClick={() => {
                const lastAssistant = [...messages]
                  .reverse()
                  .find((m) => m.role === 'assistant');
                if (lastAssistant?.text) {
                  onReplayVoice(lastAssistant.text);
                }
              }}
              className="text-xs font-semibold text-cyan-300 underline hover:text-cyan-100 whitespace-nowrap shrink-0"
            >
              আবার চেষ্টা করো
            </button>
          )}
        </div>
      )}

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  isUser
                    ? 'bg-cyan-500 text-slate-950 font-medium'
                    : msg.isError
                    ? 'border border-rose-500/35 bg-rose-500/10 text-rose-200'
                    : 'border border-slate-800 bg-[#060b14] text-slate-100'
                }`}
              >
                {msg.imagePreview && (
                  <img
                    src={msg.imagePreview}
                    alt="সংযুক্ত ছবি"
                    className="mb-2.5 max-h-52 rounded-xl object-contain"
                  />
                )}
                {msg.attachmentName && !msg.imagePreview && (
                  <div className="mb-2 inline-flex items-center gap-1.5 rounded-lg bg-black/20 px-2.5 py-1 text-xs">
                    <FileText className="h-3.5 w-3.5" />
                    <span>{msg.attachmentName}</span>
                  </div>
                )}
                <p className="whitespace-pre-wrap">{msg.text}</p>

                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-3 border-t border-slate-800 pt-2 space-y-1">
                    <p className="text-[11px] font-semibold text-cyan-300">
                      তথ্যসূত্র (Web Grounding):
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {msg.sources.map((src, i) => (
                        <a
                          key={`${src.uri}_${i}`}
                          href={src.uri}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0a1220] px-2 py-1 text-[11px] text-sky-300 hover:border-cyan-500/40"
                        >
                          <span className="max-w-[180px] truncate">{src.title}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-1 flex items-center gap-2 px-1 text-[11px] text-slate-500 font-mono tabular-nums">
                <span>{isUser ? 'জান' : 'মুন্নি'}</span>
                <span aria-hidden="true">·</span>
                <span>{formatBengaliTime(msg.timestamp)}</span>
                {!isUser && voiceReplyEnabled && onReplayVoice && (
                  <>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => onReplayVoice(msg.text)}
                      title="মুন্নির কণ্ঠে আবার শোনো"
                      className="inline-flex items-center gap-1 font-sans text-cyan-400/90 hover:text-cyan-200"
                    >
                      <Volume2 className="h-3 w-3" />
                      <span>শোনো</span>
                    </button>
                  </>
                )}
                {typeof msg.savedMemoriesCount === 'number' &&
                  msg.savedMemoriesCount > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-sans text-cyan-300">
                        জান, তোমার কথা মনে রেখেছি ({msg.savedMemoriesCount}টি স্মৃতি সেভ)
                      </span>
                    </>
                  )}
              </div>
            </div>
          );
        })}

        {isThinking && (
          <div className="flex items-start">
            <div className="inline-flex items-center gap-2 rounded-2xl border border-cyan-500/25 bg-[#060b14] px-4 py-3 text-sm text-cyan-300">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>জান, আমি ভাবছি…</span>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Starter Suggestions when chat is short */}
      {messages.length <= 2 && !isPaused && (
        <div className="border-t border-slate-800/60 bg-[#080f1d]/70 px-4 sm:px-6 py-2.5 flex items-center gap-2 overflow-x-auto">
          {STARTER_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => void onSendMessage(prompt)}
              disabled={isThinking}
              className="rounded-xl border border-slate-800 bg-[#060b14] px-3 py-1.5 text-xs text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200 whitespace-nowrap shrink-0"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-slate-800/90 bg-[#080f1d] p-3 sm:p-4"
      >
        {attachment && (
          <div className="mb-2.5 flex items-center gap-3 rounded-xl border border-cyan-500/25 bg-[#060b14] p-2">
            {attachment.previewUrl ? (
              <img
                src={attachment.previewUrl}
                alt="প্রিভিউ"
                className="h-12 w-12 rounded-lg object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-300">
                <FileText className="h-5 w-5" />
              </div>
            )}
            <span className="flex-1 text-xs text-slate-300 truncate">
              {attachment.name}
            </span>
            <button
              type="button"
              onClick={() => setAttachment(null)}
              aria-label="ফাইল সরাও"
              className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <label
            title="ছবি, PDF বা ডকুমেন্ট ফাইল যোগ করো"
            className={`flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-slate-800 bg-[#060b14] text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300 shrink-0 ${
              isPaused ? 'pointer-events-none opacity-40' : ''
            }`}
          >
            <Paperclip className="h-5 w-5" />
            <input
              type="file"
              accept="image/*,.pdf,.txt,.md,.csv,.json,.ts,.tsx,.js,.jsx,.py,.java,.kt,.xml,.html,.css,.sh"
              onChange={handleFilePick}
              disabled={isPaused}
              className="hidden"
            />
          </label>

          {speechSupported && (
            <button
              type="button"
              onClick={onToggleListening}
              disabled={isPaused || isThinking}
              aria-label={isListening ? 'শোনা বন্ধ করো' : 'ভয়েসে বলো'}
              className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors shrink-0 ${
                isListening
                  ? 'border-cyan-400 bg-cyan-500/25 text-cyan-200'
                  : 'border-slate-800 bg-[#060b14] text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300'
              } disabled:opacity-40`}
            >
              {isListening ? (
                <Mic className="h-5 w-5" />
              ) : (
                <MicOff className="h-5 w-5 opacity-80" />
              )}
            </button>
          )}

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isPaused || isThinking}
            placeholder={
              isPaused
                ? 'বিরতি চালু আছে…'
                : isListening
                ? 'জান, আমি শুনছি… বলো'
                : 'বলো জান, কী কথা বা কাজ করতে চাও? (ছবি/PDF/কোড দিতে পারো)'
            }
            className="min-w-0 flex-1 rounded-xl border border-slate-800 bg-[#060b14] px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none disabled:opacity-50"
          />

          <button
            type="submit"
            disabled={isPaused || isThinking || (!input.trim() && !attachment)}
            aria-label="পাঠাও"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">পাঠাও</span>
          </button>
        </div>
      </form>
    </div>
  );
}

