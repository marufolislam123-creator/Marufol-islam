import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChatView } from './components/ChatView';
import { ControlsAndLogView } from './components/ControlsAndLogView';
import { DashboardView } from './components/DashboardView';
import { LifeManagerView } from './components/LifeManagerView';
import { MemoriesView } from './components/MemoriesView';
import { MobileBottomNav } from './components/MobileBottomNav';
import {
  MusicPlayerModal,
  QuickNoteModal,
  ScanImageModal,
} from './components/QuickModals';
import { TopBar } from './components/TopBar';
import {
  ActivityLogEntry,
  ActivityType,
  AppTab,
  AutomationRule,
  ChatAttachment,
  ChatGroundingSource,
  ChatMessage,
  CustomSkill,
  FinanceEntry,
  LifeTask,
  MemoryCategory,
  MemoryItem,
  MoodId,
  MunniSettings,
  OrbStatus,
  WeatherInfo,
} from './types/munni';
import { decryptVaultData, encryptVaultData } from './utils/crypto';
import { generateOfflineReply } from './utils/offlineBrain';
import {
  createId,
  getInitialChatMessages,
  loadActivityLog,
  loadAutomations,
  loadChatMessages,
  loadCustomSkills,
  loadFinances,
  loadLifeTasks,
  loadMemories,
  loadSettings,
  MOOD_OPTIONS,
  normalizeCategory,
  parseMemoryImportJson,
  saveActivityLog,
  saveAutomations,
  saveChatMessages,
  saveCustomSkills,
  saveFinances,
  saveLifeTasks,
  saveMemories,
  saveSettings,
} from './utils/storage';
import {
  base64ToAudioBlobUrl,
  GEMINI_FEMALE_VOICES,
  pickExplicitFemaleBrowserVoice,
} from './utils/voice';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event?: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [memories, setMemories] = useState<MemoryItem[]>(() => loadMemories());
  const [tasks, setTasks] = useState<LifeTask[]>(() => loadLifeTasks());
  const [finances, setFinances] = useState<FinanceEntry[]>(() => loadFinances());
  const [automations, setAutomations] = useState<AutomationRule[]>(() =>
    loadAutomations()
  );
  const [customSkills, setCustomSkills] = useState<CustomSkill[]>(() =>
    loadCustomSkills()
  );
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>(() =>
    loadActivityLog()
  );
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    loadChatMessages()
  );
  const [settings, setSettings] = useState<MunniSettings>(() => loadSettings());

  const [isThinking, setIsThinking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isLoadingVoice, setIsLoadingVoice] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceStatusMessage, setVoiceStatusMessage] = useState<string | null>(null);

  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [allVoices, setAllVoices] = useState<SpeechSynthesisVoice[]>([]);

  const [noteOpen, setNoteOpen] = useState(false);
  const [musicOpen, setMusicOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const handsFreeRef = useRef<boolean>(settings.handsFreeVoiceMode);
  const isPausedRef = useRef<boolean>(settings.isPaused);
  const selectedVoiceURIRef = useRef<string>(settings.selectedVoiceURI || '');
  const wakeWordEnabledRef = useRef<boolean>(settings.wakeWordEnabled);
  const wakeWordPhraseRef = useRef<string>(settings.wakeWordPhrase || 'মুন্নি');
  const isThinkingRef = useRef<boolean>(isThinking);
  const isLoadingVoiceRef = useRef<boolean>(isLoadingVoice);
  const isSpeakingRef = useRef<boolean>(isSpeaking);
  const isListeningRef = useRef<boolean>(isListening);
  const manualStopRef = useRef<boolean>(false);
  const restartTimerRef = useRef<number | null>(null);
  const silentTimeoutsRef = useRef<number>(0);
  const startListeningRef = useRef<() => void>(() => {});
  const handleSendMessageRef = useRef<
    (text: string, attachment?: ChatAttachment) => Promise<void>
  >(async () => {});

  useEffect(() => {
    handsFreeRef.current = settings.handsFreeVoiceMode;
  }, [settings.handsFreeVoiceMode]);

  useEffect(() => {
    isPausedRef.current = settings.isPaused;
  }, [settings.isPaused]);

  useEffect(() => {
    selectedVoiceURIRef.current = settings.selectedVoiceURI || '';
  }, [settings.selectedVoiceURI]);

  useEffect(() => {
    isThinkingRef.current = isThinking;
  }, [isThinking]);

  useEffect(() => {
    isLoadingVoiceRef.current = isLoadingVoice;
  }, [isLoadingVoice]);

  useEffect(() => {
    isSpeakingRef.current = isSpeaking;
  }, [isSpeaking]);

  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const syncVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        setAllVoices(voices);
      }
    };
    syncVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', syncVoices);
    };
  }, []);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: unknown })
          .webkitSpeechRecognition
    );

  useEffect(() => {
    wakeWordEnabledRef.current = settings.wakeWordEnabled;
    wakeWordPhraseRef.current = settings.wakeWordPhrase || 'মুন্নি';
  }, [settings.wakeWordEnabled, settings.wakeWordPhrase]);

  // Persist state to LocalStorage
  useEffect(() => {
    saveMemories(memories);
  }, [memories]);

  useEffect(() => {
    saveLifeTasks(tasks);
  }, [tasks]);

  useEffect(() => {
    saveFinances(finances);
  }, [finances]);

  useEffect(() => {
    saveAutomations(automations);
  }, [automations]);

  useEffect(() => {
    saveCustomSkills(customSkills);
  }, [customSkills]);

  useEffect(() => {
    saveActivityLog(activityLog);
  }, [activityLog]);

  useEffect(() => {
    saveChatMessages(messages);
  }, [messages]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const financeSummary = useMemo(() => {
    const income = finances
      .filter((f) => f.type === 'income')
      .reduce((acc, f) => acc + f.amount, 0);
    const expense = finances
      .filter((f) => f.type === 'expense')
      .reduce((acc, f) => acc + f.amount, 0);
    return { income, expense, balance: income - expense };
  }, [finances]);

  const appendLog = useCallback(
    (type: ActivityType, summary: string, detail?: string) => {
      const entry: ActivityLogEntry = {
        id: createId('act'),
        type,
        summary,
        detail,
        timestamp: new Date().toISOString(),
      };
      setActivityLog((prev) => [entry, ...prev].slice(0, 120));
    },
    []
  );

  const fetchWeather = useCallback(
    async (latOverride?: number, lonOverride?: number, cityOverride?: string) => {
      setWeatherLoading(true);
      try {
        const lat = latOverride ?? settings.lat;
        const lon = lonOverride ?? settings.lon;
        const res = await fetch(`/api/weather?lat=${lat}&lon=${lon}`);
        if (!res.ok) return;
        const data = await res.json();
        setWeather({
          temperature: data.temperature,
          feelsLike: data.feelsLike,
          humidity: data.humidity,
          windSpeed: data.windSpeed,
          labelBn: data.labelBn,
          labelEn: data.labelEn,
          kind: data.kind,
          city: cityOverride ?? settings.city,
          updatedAt: new Date().toISOString(),
        });
      } catch {
        // Ignore network error quietly
      } finally {
        setWeatherLoading(false);
      }
    },
    [settings.city, settings.lat, settings.lon]
  );

  useEffect(() => {
    void fetchWeather();
  }, [fetchWeather]);

  const scheduleHandsFreeListen = useCallback((delayMs = 350) => {
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (!handsFreeRef.current || isPausedRef.current) return;
    restartTimerRef.current = window.setTimeout(() => {
      restartTimerRef.current = null;
      if (
        handsFreeRef.current &&
        !isPausedRef.current &&
        !isThinkingRef.current &&
        !isLoadingVoiceRef.current &&
        !isSpeakingRef.current &&
        !isListeningRef.current
      ) {
        startListeningRef.current();
      }
    }, delayMs);
  }, []);

  const cleanupAudioElement = useCallback(() => {
    if (audioRef.current) {
      try {
        audioRef.current.onplay = null;
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
        audioRef.current.pause();
        audioRef.current.src = '';
      } catch {
        // Ignore
      }
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      try {
        URL.revokeObjectURL(audioUrlRef.current);
      } catch {
        // Ignore
      }
      audioUrlRef.current = null;
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    if (ttsAbortRef.current) {
      try {
        ttsAbortRef.current.abort();
      } catch {
        // Ignore
      }
      ttsAbortRef.current = null;
    }
    cleanupAudioElement();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    utteranceRef.current = null;
    setIsLoadingVoice(false);
    isLoadingVoiceRef.current = false;
    setIsSpeaking(false);
    isSpeakingRef.current = false;
    setVoiceStatusMessage(null);
  }, [cleanupAudioElement]);

  const speakWithBrowserFemaleFallback = useCallback(
    (text: string): boolean => {
      if (
        typeof window === 'undefined' ||
        !('speechSynthesis' in window)
      ) {
        return false;
      }

      const latestVoices =
        allVoices.length > 0
          ? allVoices
          : window.speechSynthesis.getVoices();
      const femaleVoice = pickExplicitFemaleBrowserVoice(latestVoices);

      // Strictly forbidden to use any male or unverified browser voice
      if (!femaleVoice) {
        return false;
      }

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.voice = femaleVoice;
        utterance.lang = 'bn-BD';
        utterance.rate = 0.95;
        utterance.pitch = 1.25;

        utteranceRef.current = utterance;
        utterance.onstart = () => {
          setVoiceStatusMessage(null);
          setIsSpeaking(true);
          isSpeakingRef.current = true;
        };
        utterance.onend = () => {
          setIsSpeaking(false);
          isSpeakingRef.current = false;
          utteranceRef.current = null;
          if (handsFreeRef.current && !isPausedRef.current) {
            scheduleHandsFreeListen(350);
          }
        };
        utterance.onerror = () => {
          setIsSpeaking(false);
          isSpeakingRef.current = false;
          utteranceRef.current = null;
          if (handsFreeRef.current && !isPausedRef.current) {
            scheduleHandsFreeListen(400);
          }
        };

        window.speechSynthesis.speak(utterance);
        return true;
      } catch (ttsErr) {
        console.error('[Munni AI] Browser female SpeechSynthesis fallback error:', ttsErr);
        setIsSpeaking(false);
        isSpeakingRef.current = false;
        return false;
      }
    },
    [allVoices, scheduleHandsFreeListen]
  );

  const playGeminiTtsOnce = useCallback(
    async (
      text: string,
      voiceName: string,
      signal: AbortSignal
    ): Promise<void> => {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voiceName }),
        signal,
      });

      if (!res.ok) {
        const errPayload = await res.text().catch(() => '');
        throw new Error(`TTS HTTP ${res.status}: ${errPayload.slice(0, 180)}`);
      }

      const data = (await res.json()) as {
        audioBase64?: string;
        mimeType?: string;
      };
      if (!data.audioBase64) {
        throw new Error('Empty TTS audio payload');
      }

      if (signal.aborted || isPausedRef.current) {
        return;
      }

      cleanupAudioElement();
      const blobUrl = base64ToAudioBlobUrl(
        data.audioBase64,
        data.mimeType || 'audio/wav'
      );
      audioUrlRef.current = blobUrl;

      const audio = new Audio(blobUrl);
      audioRef.current = audio;

      await new Promise<void>((resolve, reject) => {
        let settled = false;

        audio.onplay = () => {
          setIsLoadingVoice(false);
          isLoadingVoiceRef.current = false;
          setVoiceStatusMessage(null);
          setIsSpeaking(true);
          isSpeakingRef.current = true;
          if (!settled) {
            settled = true;
            resolve();
          }
        };

        audio.onended = () => {
          cleanupAudioElement();
          setIsLoadingVoice(false);
          isLoadingVoiceRef.current = false;
          setIsSpeaking(false);
          isSpeakingRef.current = false;
          if (handsFreeRef.current && !isPausedRef.current) {
            scheduleHandsFreeListen(350);
          }
          if (!settled) {
            settled = true;
            resolve();
          }
        };

        audio.onerror = () => {
          cleanupAudioElement();
          setIsSpeaking(false);
          isSpeakingRef.current = false;
          if (!settled) {
            settled = true;
            reject(new Error('Audio element playback failed'));
          } else if (handsFreeRef.current && !isPausedRef.current) {
            scheduleHandsFreeListen(400);
          }
        };

        audio.play().catch((playErr) => {
          cleanupAudioElement();
          setIsSpeaking(false);
          isSpeakingRef.current = false;
          if (!settled) {
            settled = true;
            reject(playErr);
          }
        });
      });
    },
    [cleanupAudioElement, scheduleHandsFreeListen]
  );

  const speakText = useCallback(
    async (text: string) => {
      if (!settings.voiceReplyEnabled || typeof window === 'undefined') {
        if (handsFreeRef.current && !isPausedRef.current) {
          scheduleHandsFreeListen(400);
        }
        return;
      }

      stopSpeaking();

      const validVoiceIds = GEMINI_FEMALE_VOICES.map((v) => v.id);
      const primaryVoice = validVoiceIds.includes(
        selectedVoiceURIRef.current as 'Aoede' | 'Kore' | 'Leda' | 'Zephyr'
      )
        ? selectedVoiceURIRef.current
        : 'Aoede';
      const retryVoice = primaryVoice === 'Aoede' ? 'Kore' : 'Aoede';

      const controller = new AbortController();
      ttsAbortRef.current = controller;

      try {
        setIsLoadingVoice(true);
        isLoadingVoiceRef.current = true;
        setVoiceStatusMessage(null);

        await playGeminiTtsOnce(text, primaryVoice, controller.signal);
      } catch (firstErr) {
        if (controller.signal.aborted || isPausedRef.current) {
          setIsLoadingVoice(false);
          isLoadingVoiceRef.current = false;
          return;
        }
        console.warn('[Munni AI] Primary Gemini Female TTS failed, retrying:', firstErr);
        setVoiceStatusMessage(
          'জান, আমার কণ্ঠ তৈরি করতে একটু সমস্যা হচ্ছে। আবার চেষ্টা করছি।'
        );

        // Brief pause before automatic retry with secondary female voice (Kore / Aoede)
        await new Promise((r) => window.setTimeout(r, 900));
        if (controller.signal.aborted || isPausedRef.current) {
          setIsLoadingVoice(false);
          isLoadingVoiceRef.current = false;
          return;
        }

        try {
          await playGeminiTtsOnce(text, retryVoice, controller.signal);
        } catch (retryErr) {
          if (controller.signal.aborted || isPausedRef.current) {
            setIsLoadingVoice(false);
            isLoadingVoiceRef.current = false;
            return;
          }
          console.error('[Munni AI] Retry Gemini Female TTS failed:', retryErr);
          setIsLoadingVoice(false);
          isLoadingVoiceRef.current = false;
          setIsSpeaking(false);
          isSpeakingRef.current = false;

          const spokeFemaleFallback = speakWithBrowserFemaleFallback(text);
          if (!spokeFemaleFallback) {
            // Stay silent rather than ever speaking in an unverified/male voice
            setVoiceStatusMessage(
              'জান, আমার কণ্ঠ তৈরি করতে একটু সমস্যা হচ্ছে। আবার চেষ্টা করছি।'
            );
            if (handsFreeRef.current && !isPausedRef.current) {
              scheduleHandsFreeListen(600);
            }
          }
        }
      } finally {
        if (ttsAbortRef.current === controller) {
          ttsAbortRef.current = null;
        }
      }
    },
    [
      playGeminiTtsOnce,
      scheduleHandsFreeListen,
      settings.voiceReplyEnabled,
      speakWithBrowserFemaleFallback,
      stopSpeaking,
    ]
  );

  const mergeAutoMemories = useCallback(
    (
      extracted: Array<{ category: string; key: string; content: string }>
    ): number => {
      if (!Array.isArray(extracted) || extracted.length === 0) return 0;
      let addedOrUpdated = 0;
      const now = new Date().toISOString();

      setMemories((prev) => {
        const next = [...prev];
        for (const item of extracted) {
          const cleanKey = String(item.key ?? '').trim();
          const cleanContent = String(item.content ?? '').trim();
          if (!cleanKey || !cleanContent) continue;

          const normalizedCat = normalizeCategory(item.category);
          const existingIdx = next.findIndex(
            (m) =>
              m.key.toLowerCase() === cleanKey.toLowerCase() ||
              m.content.toLowerCase() === cleanContent.toLowerCase()
          );

          if (existingIdx >= 0) {
            if (next[existingIdx].content !== cleanContent) {
              next[existingIdx] = {
                ...next[existingIdx],
                category: normalizedCat,
                content: cleanContent,
                updatedAt: now,
              };
              addedOrUpdated += 1;
            }
          } else {
            next.unshift({
              id: createId('mem'),
              category: normalizedCat,
              key: cleanKey,
              content: cleanContent,
              source: 'auto',
              createdAt: now,
              updatedAt: now,
            });
            addedOrUpdated += 1;
          }
        }
        return next;
      });

      if (addedOrUpdated > 0) {
        appendLog(
          'memory_add',
          `কথোপকথন থেকে ${addedOrUpdated}টি স্মৃতি অটো-সেভ হয়েছে`,
          extracted.map((e) => e.key).join(', ')
        );
      }

      return addedOrUpdated;
    },
    [appendLog]
  );

  // Scheduled due reminders / alarms watcher
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (settings.isPaused) return;
      const nowMs = Date.now();
      const dueItems = tasks.filter(
        (t) =>
          !t.completed &&
          !t.notified &&
          t.dueAt &&
          !Number.isNaN(Date.parse(t.dueAt)) &&
          Date.parse(t.dueAt) <= nowMs
      );
      if (dueItems.length === 0) return;

      setTasks((prev) =>
        prev.map((item) =>
          dueItems.some((d) => d.id === item.id)
            ? { ...item, notified: true }
            : item
        )
      );

      for (const item of dueItems) {
        const msgText = `জান, তোমার "${item.title}" কাজের সময় হয়ে গেছে।`;
        appendLog('life_task', `রিমাইন্ডার বেজেছে: ${item.title}`);
        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification('Munni AI রিমাইন্ডার', { body: msgText });
          } catch {
            // Ignore notification errors in restricted iframes
          }
        }
        void speakText(msgText);
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [appendLog, settings.isPaused, speakText, tasks]);

  const handleSendMessage = useCallback(
    async (text: string, attachment?: ChatAttachment) => {
      if (settings.isPaused) return;
      const trimmed = text.trim();
      if (!trimmed && !attachment) return;

      const userMsg: ChatMessage = {
        id: createId('msg'),
        role: 'user',
        text:
          trimmed ||
          (attachment?.isImage
            ? 'জান, এই ছবিটা একটু দেখো তো।'
            : `জান, "${attachment?.name || 'ফাইল'}"-টি একটু পড়ে দেখো তো।`),
        timestamp: new Date().toISOString(),
        imagePreview: attachment?.previewUrl,
        attachmentName: attachment?.name,
      };

      const historySnapshot = messages
        .filter((m) => !m.isError)
        .slice(-12)
        .map((m) => ({ role: m.role, text: m.text }));

      setMessages((prev) => [...prev, userMsg]);
      setIsThinking(true);

      // Offline Mode or No Network -> Local Offline Brain
      const isOffline =
        settings.offlineMode ||
        (typeof navigator !== 'undefined' && !navigator.onLine);

      if (isOffline && !attachment) {
        const offlineRes = generateOfflineReply(
          userMsg.text,
          memories,
          tasks,
          finances
        );
        if (offlineRes.newMemory) {
          const mem = offlineRes.newMemory;
          mergeAutoMemories([mem]);
        }
        if (offlineRes.newTask) {
          const newTaskItem: LifeTask = {
            id: createId('tsk'),
            title: offlineRes.newTask.title,
            category: offlineRes.newTask.category,
            completed: false,
            createdAt: new Date().toISOString(),
          };
          setTasks((prev) => [newTaskItem, ...prev]);
          appendLog('life_task', `অফলাইনে নতুন কাজ যুক্ত: ${newTaskItem.title}`);
        }
        if (offlineRes.newFinance) {
          const nf = offlineRes.newFinance;
          const entry: FinanceEntry = {
            id: createId('fin'),
            type: nf.type,
            amount: nf.amount,
            category: nf.category,
            note: nf.note,
            date: new Date().toISOString().slice(0, 10),
            createdAt: new Date().toISOString(),
          };
          setFinances((prev) => [entry, ...prev]);
          appendLog(
            'finance',
            `অফলাইনে ${nf.type === 'income' ? 'আয়' : 'খরচ'} ৳${nf.amount} লেখা হয়েছে`
          );
        }

        const offlineMsg: ChatMessage = {
          id: createId('msg'),
          role: 'assistant',
          text: offlineRes.reply,
          timestamp: new Date().toISOString(),
          savedMemoriesCount: offlineRes.newMemory ? 1 : 0,
        };
        setMessages((prev) => [...prev, offlineMsg]);
        setIsThinking(false);
        isThinkingRef.current = false;
        void speakText(offlineRes.reply);
        return;
      }

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: userMsg.text,
            history: historySnapshot,
            memories: memories.map((m) => ({
              category: m.category,
              key: m.key,
              content: m.content,
            })),
            tasks: tasks.map((t) => ({
              title: t.title,
              category: t.category,
              dueAt: t.dueAt,
              completed: t.completed,
            })),
            financeSummary,
            customSkills: customSkills
              .filter((s) => s.enabled)
              .map((s) => ({ name: s.name, instruction: s.instruction })),
            mood: MOOD_OPTIONS.find((m) => m.id === settings.mood)?.labelBn,
            model: settings.aiModel,
            webSearchEnabled: settings.webSearchEnabled,
            currentTimeString: new Date().toLocaleString('en-US', {
              dateStyle: 'full',
              timeStyle: 'short',
            }),
            attachmentBase64: attachment?.base64,
            attachmentMimeType: attachment?.mimeType,
            attachmentName: attachment?.name,
          }),
        });

        const rawResponseText = await res.text();
        let data: {
          reply?: string;
          newMemories?: Array<{ category: string; key: string; content: string }>;
          newTasks?: Array<{ title: string; category: string; dueAt?: string }>;
          newFinances?: Array<{
            type: 'expense' | 'income';
            amount: number;
            category: string;
            note: string;
          }>;
          sources?: ChatGroundingSource[];
          detectedMood?: string;
          error?: string;
          detail?: string;
        } = {};

        try {
          data = rawResponseText ? JSON.parse(rawResponseText) : {};
        } catch {
          data = {
            error: `সার্ভার থেকে অপ্রত্যাশিত উত্তর এসেছে (HTTP ${res.status})`,
            detail: rawResponseText.slice(0, 220),
          };
        }

        if (!res.ok) {
          console.error('[Munni AI] /api/chat failed:', res.status, data);
          const combinedError = data.detail
            ? `${data.error || 'এআই সংযোগে সমস্যা হয়েছে।'}\n\nত্রুটির বিবরণ: ${data.detail}`
            : data.error || `জান, এআই সার্ভারে সংযোগ করা যায়নি (HTTP ${res.status})।`;
          throw new Error(combinedError);
        }

        const savedCount = mergeAutoMemories(data.newMemories ?? []);

        if (Array.isArray(data.newTasks) && data.newTasks.length > 0) {
          const nowIso = new Date().toISOString();
          const createdTasks: LifeTask[] = data.newTasks
            .filter((t) => t && t.title)
            .map((t) => ({
              id: createId('tsk'),
              title: String(t.title).trim(),
              category:
                t.category === 'alarm' ||
                t.category === 'date' ||
                t.category === 'routine'
                  ? t.category
                  : 'task',
              dueAt: t.dueAt ? String(t.dueAt) : undefined,
              completed: false,
              createdAt: nowIso,
            }));
          if (createdTasks.length > 0) {
            setTasks((prev) => [...createdTasks, ...prev]);
            appendLog(
              'life_task',
              `কথোপকথন থেকে ${createdTasks.length}টি কাজ/রিমাইন্ডার যোগ হয়েছে`,
              createdTasks.map((t) => t.title).join(', ')
            );
          }
        }

        if (Array.isArray(data.newFinances) && data.newFinances.length > 0) {
          const nowIso = new Date().toISOString();
          const createdFin: FinanceEntry[] = data.newFinances
            .filter((f) => f && Number(f.amount) > 0)
            .map((f) => ({
              id: createId('fin'),
              type: f.type === 'income' ? 'income' : 'expense',
              amount: Number(f.amount),
              category: String(f.category || 'সাধারণ'),
              note: String(f.note || f.category || ''),
              date: nowIso.slice(0, 10),
              createdAt: nowIso,
            }));
          if (createdFin.length > 0) {
            setFinances((prev) => [...createdFin, ...prev]);
            appendLog(
              'finance',
              `${createdFin.length}টি আয়/খরচের হিসাব অটো-সেভ হয়েছে`
            );
          }
        }

        if (
          data.detectedMood &&
          MOOD_OPTIONS.some((m) => m.id === data.detectedMood)
        ) {
          setSettings((prev) => ({
            ...prev,
            mood: data.detectedMood as MoodId,
          }));
        }

        const replyText = String(
          data.reply || 'জান আমি আছি, বলো কীভাবে সাহায্য করতে পারি?'
        );

        const assistantMsg: ChatMessage = {
          id: createId('msg'),
          role: 'assistant',
          text: replyText,
          timestamp: new Date().toISOString(),
          savedMemoriesCount: savedCount,
          sources: Array.isArray(data.sources) ? data.sources : [],
        };

        setMessages((prev) => [...prev, assistantMsg]);
        setIsThinking(false);
        isThinkingRef.current = false;
        void speakText(replyText);

        if (attachment) {
          appendLog(
            'scan',
            `ফাইল/ছবি বিশ্লেষণ সম্পন্ন: ${attachment.name}`,
            userMsg.text
          );
        }
      } catch (err: unknown) {
        console.error('[Munni AI] Chat request error:', err);
        const errMsg =
          err instanceof Error
            ? err.message
            : 'জান, এআই সার্ভিসের সাথে সংযোগ করতে একটু সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করো।';
        setMessages((prev) => [
          ...prev,
          {
            id: createId('msg'),
            role: 'assistant',
            text: errMsg,
            timestamp: new Date().toISOString(),
            isError: true,
          },
        ]);
        setIsThinking(false);
        isThinkingRef.current = false;
        void speakText(errMsg);
      }
    },
    [
      appendLog,
      customSkills,
      financeSummary,
      finances,
      memories,
      mergeAutoMemories,
      messages,
      settings.aiModel,
      settings.isPaused,
      settings.mood,
      settings.offlineMode,
      settings.webSearchEnabled,
      speakText,
      tasks,
    ]
  );

  useEffect(() => {
    handleSendMessageRef.current = handleSendMessage;
  }, [handleSendMessage]);

  const stopListening = useCallback(() => {
    manualStopRef.current = true;
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    isListeningRef.current = false;
  }, []);

  const startListening = useCallback(() => {
    if (isPausedRef.current || isListeningRef.current || isThinkingRef.current) {
      return;
    }

    const SpeechCtor =
      (
        window as unknown as {
          SpeechRecognition?: new () => SpeechRecognitionInstance;
        }
      ).SpeechRecognition ||
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
        }
      ).webkitSpeechRecognition;

    if (!SpeechCtor) return;

    manualStopRef.current = false;
    let receivedResult = false;

    const recognition = new SpeechCtor();
    recognition.lang = 'bn-BD';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      receivedResult = true;
      silentTimeoutsRef.current = 0;
      setIsListening(false);
      isListeningRef.current = false;
      recognitionRef.current = null;

      if (transcript) {
        if (wakeWordEnabledRef.current && handsFreeRef.current) {
          const phrase = (wakeWordPhraseRef.current || 'মুন্নি').trim().toLowerCase();
          if (phrase && !transcript.toLowerCase().includes(phrase)) {
            scheduleHandsFreeListen(350);
            return;
          }
        }
        void handleSendMessageRef.current(transcript);
      } else if (handsFreeRef.current && !isPausedRef.current) {
        scheduleHandsFreeListen(400);
      }
    };

    recognition.onerror = (event) => {
      const errCode = event?.error || 'unknown';
      console.error('[Munni AI] SpeechRecognition error:', errCode);
      setIsListening(false);
      isListeningRef.current = false;
      recognitionRef.current = null;

      if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
        manualStopRef.current = true;
        setSettings((prev) => ({ ...prev, handsFreeVoiceMode: false }));
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      isListeningRef.current = false;
      recognitionRef.current = null;

      if (
        !receivedResult &&
        !manualStopRef.current &&
        handsFreeRef.current &&
        !isPausedRef.current &&
        !isThinkingRef.current &&
        !isLoadingVoiceRef.current &&
        !isSpeakingRef.current
      ) {
        silentTimeoutsRef.current += 1;
        if (silentTimeoutsRef.current <= 3) {
          scheduleHandsFreeListen(500);
        } else {
          silentTimeoutsRef.current = 0;
          setSettings((prev) => ({ ...prev, handsFreeVoiceMode: false }));
        }
      }
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    isListeningRef.current = true;
    try {
      recognition.start();
    } catch (startErr) {
      console.error('[Munni AI] SpeechRecognition start error:', startErr);
      setIsListening(false);
      isListeningRef.current = false;
      recognitionRef.current = null;
    }
  }, [scheduleHandsFreeListen]);

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  const toggleListening = useCallback(() => {
    if (settings.isPaused) return;
    if (isListening) {
      stopListening();
    } else {
      silentTimeoutsRef.current = 0;
      startListening();
    }
  }, [isListening, settings.isPaused, startListening, stopListening]);

  const handleToggleHandsFree = useCallback(() => {
    if (settings.isPaused) return;
    const nextHandsFree = !settings.handsFreeVoiceMode;
    silentTimeoutsRef.current = 0;
    handsFreeRef.current = nextHandsFree;

    setSettings((prev) => ({
      ...prev,
      handsFreeVoiceMode: nextHandsFree,
      voiceReplyEnabled: nextHandsFree ? true : prev.voiceReplyEnabled,
    }));

    if (nextHandsFree) {
      stopSpeaking();
      startListening();
    } else {
      stopListening();
    }
  }, [
    settings.handsFreeVoiceMode,
    settings.isPaused,
    startListening,
    stopListening,
    stopSpeaking,
  ]);

  const handleTogglePause = () => {
    const nextPaused = !settings.isPaused;
    if (nextPaused) {
      stopListening();
      stopSpeaking();
    }
    setSettings((prev) => ({
      ...prev,
      isPaused: nextPaused,
      handsFreeVoiceMode: nextPaused ? false : prev.handsFreeVoiceMode,
    }));
    appendLog(
      'kill_switch',
      nextPaused
        ? 'মাস্টার পজ (Kill Switch) চালু করা হয়েছে'
        : 'মুন্নিকে আবার সক্রিয় করা হয়েছে',
      nextPaused
        ? 'সব এআই উত্তর ও অটো-মেমোরি সেভ বিরতিতে রাখা হয়েছে।'
        : 'স্বাভাবিক কথোপকথন ও স্মৃতি সিস্টেম চালু।'
    );
  };

  const handleAddMemory = (
    category: MemoryCategory,
    key: string,
    content: string
  ) => {
    const now = new Date().toISOString();
    const newItem: MemoryItem = {
      id: createId('mem'),
      category,
      key,
      content,
      source: 'manual',
      createdAt: now,
      updatedAt: now,
    };
    setMemories((prev) => [newItem, ...prev]);
    appendLog('memory_add', `নতুন স্মৃতি যোগ হয়েছে: ${key}`, content);
  };

  const handleUpdateMemory = (
    id: string,
    updates: { category: MemoryCategory; key: string; content: string }
  ) => {
    const now = new Date().toISOString();
    setMemories((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, ...updates, updatedAt: now } : item
      )
    );
    appendLog(
      'memory_update',
      `স্মৃতি সংশোধন করা হয়েছে: ${updates.key}`,
      updates.content
    );
  };

  const handleDeleteMemory = (id: string) => {
    const target = memories.find((m) => m.id === id);
    setMemories((prev) => prev.filter((item) => item.id !== id));
    if (target) {
      appendLog('memory_delete', `স্মৃতি মুছে ফেলা হয়েছে: ${target.key}`);
    }
  };

  const handleExportJson = () => {
    const payload = {
      app: 'Munni AI',
      exportedAt: new Date().toISOString(),
      memories,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `munni-memories-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    appendLog(
      'memory_export',
      `${memories.length}টি স্মৃতি JSON ফাইল হিসেবে ব্যাকআপ নেওয়া হয়েছে`
    );
  };

  const handleImportJson = (
    rawJson: string,
    mode: 'merge' | 'replace'
  ): string => {
    const imported = parseMemoryImportJson(rawJson);
    if (mode === 'replace') {
      setMemories(imported);
      appendLog(
        'memory_import',
        `JSON ব্যাকআপ থেকে ${imported.length}টি স্মৃতি রিস্টোর (Replace) করা হয়েছে`
      );
      return `জান, ব্যাকআপ থেকে ${imported.length}টি স্মৃতি রিস্টোর করা হয়েছে।`;
    }

    let addedCount = 0;
    setMemories((prev) => {
      const existingMap = new Map(prev.map((m) => [m.id, m]));
      for (const item of imported) {
        if (!existingMap.has(item.id)) {
          addedCount += 1;
        }
        existingMap.set(item.id, item);
      }
      return Array.from(existingMap.values());
    });

    appendLog(
      'memory_import',
      `JSON ব্যাকআপ মার্জ সম্পন্ন (${imported.length}টি এন্ট্রি প্রসেসড)`
    );
    return `জান, ব্যাকআপ থেকে ${imported.length}টি স্মৃতি সফলভাবে মার্জ করা হয়েছে (${addedCount}টি নতুন)।`;
  };

  const handleExportEncrypted = async (passphrase: string) => {
    const envelope = await encryptVaultData(
      {
        memories,
        tasks,
        finances,
        automations,
        customSkills,
      },
      passphrase
    );
    const blob = new Blob([JSON.stringify(envelope, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `munni-encrypted-vault-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    appendLog('security', 'AES-256 এনক্রিপ্টেড ভল্ট ব্যাকআপ নেওয়া হয়েছে');
  };

  const handleImportEncrypted = async (
    rawText: string,
    passphrase: string,
    mode: 'merge' | 'replace'
  ): Promise<string> => {
    const decrypted = await decryptVaultData<{
      memories?: MemoryItem[];
      tasks?: LifeTask[];
      finances?: FinanceEntry[];
    }>(rawText, passphrase);

    const importedMems = Array.isArray(decrypted.memories)
      ? decrypted.memories
      : [];
    const importedTasks = Array.isArray(decrypted.tasks) ? decrypted.tasks : [];
    const importedFin = Array.isArray(decrypted.finances)
      ? decrypted.finances
      : [];

    if (mode === 'replace') {
      setMemories(importedMems);
      setTasks(importedTasks);
      setFinances(importedFin);
    } else {
      setMemories((prev) => {
        const map = new Map(prev.map((m) => [m.id, m]));
        for (const m of importedMems) map.set(m.id, m);
        return Array.from(map.values());
      });
      setTasks((prev) => {
        const map = new Map(prev.map((t) => [t.id, t]));
        for (const t of importedTasks) map.set(t.id, t);
        return Array.from(map.values());
      });
      setFinances((prev) => {
        const map = new Map(prev.map((f) => [f.id, f]));
        for (const f of importedFin) map.set(f.id, f);
        return Array.from(map.values());
      });
    }

    appendLog(
      'security',
      `AES-256 এনক্রিপ্টেড ভল্ট রিস্টোর সম্পন্ন (${importedMems.length} স্মৃতি)`
    );
    return `জান, এনক্রিপ্টেড ভল্ট থেকে ${importedMems.length}টি স্মৃতি, ${importedTasks.length}টি কাজ ও ${importedFin.length}টি হিসাব সফলভাবে রিস্টোর হয়েছে!`;
  };

  const handleExecuteAndroidCommand = async (
    titleBn: string,
    shellCommand: string
  ): Promise<{ executedOnBridge: boolean; output: string }> => {
    const bridgeUrl = settings.termuxBridgeUrl.trim().replace(/\/$/, '');
    if (!bridgeUrl) {
      appendLog('android_cmd', `কমান্ড প্রস্তুত: ${titleBn}`, shellCommand);
      return {
        executedOnBridge: false,
        output: `প্রস্তুত কমান্ড (Termux Bridge যুক্ত করলে সরাসরি ফোনে চলবে): ${shellCommand}`,
      };
    }

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (settings.termuxBridgeToken.trim()) {
        headers.Authorization = `Bearer ${settings.termuxBridgeToken.trim()}`;
      }
      const res = await fetch(bridgeUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({ command: shellCommand }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        stdout?: string;
        stderr?: string;
      };
      appendLog(
        'android_cmd',
        `Android Root কমান্ড সম্পন্ন: ${titleBn}`,
        shellCommand
      );
      return {
        executedOnBridge: true,
        output:
          json.stdout?.trim() ||
          json.stderr?.trim() ||
          `ফোনে সফলভাবে চলেছে: ${shellCommand}`,
      };
    } catch {
      appendLog(
        'android_cmd',
        `Termux Bridge সংযোগ পাওয়া যায়নি: ${titleBn}`,
        shellCommand
      );
      return {
        executedOnBridge: false,
        output: `Termux Bridge-এ সংযোগ করা যায়নি। কমান্ড: ${shellCommand}`,
      };
    }
  };

  const handleRunAutomation = async (rule: AutomationRule) => {
    if (settings.isPaused) return;
    for (const step of rule.steps) {
      if (step.startsWith('su ') || step.startsWith('termux-')) {
        await handleExecuteAndroidCommand(rule.name, step);
      }
    }
    setAutomations((prev) =>
      prev.map((r) =>
        r.id === rule.id ? { ...r, lastRunAt: new Date().toISOString() } : r
      )
    );
    appendLog('automation', `অটোমেশন চলেছে: ${rule.name}`);
    void speakText(`জান, "${rule.name}" অটোমেশন সম্পন্ন করেছি।`);
  };

  const handleClearChat = () => {
    setMessages(getInitialChatMessages());
    appendLog('chat_clear', 'চ্যাটের কথোপকথন রিসেট করা হয়েছে (স্থায়ী স্মৃতি অক্ষুণ্ণ)');
  };

  const orbStatus: OrbStatus = settings.isPaused
    ? 'paused'
    : isListening
    ? 'listening'
    : isThinking
    ? 'thinking'
    : isSpeaking
    ? 'speaking'
    : 'idle';

  const activeGeminiVoice =
    GEMINI_FEMALE_VOICES.find((v) => v.id === settings.selectedVoiceURI) ??
    GEMINI_FEMALE_VOICES[0];
  const activeVoiceName = activeGeminiVoice.labelBn;
  const pendingTasksCount = tasks.filter((t) => !t.completed).length;

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 relative overflow-x-hidden">
      {/* Subtle top atmospheric cyan aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(6,182,212,0.16),transparent_70%)]"
      />

      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isPaused={settings.isPaused}
        onTogglePause={handleTogglePause}
      />

      <main className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-5 pb-24 md:pb-12">
        {activeTab === 'dashboard' && (
          <DashboardView
            isPaused={settings.isPaused}
            orbStatus={orbStatus}
            speechSupported={speechSupported}
            handsFreeVoiceMode={settings.handsFreeVoiceMode}
            isLoadingVoice={isLoadingVoice}
            voiceStatusMessage={voiceStatusMessage}
            activeVoiceName={activeVoiceName}
            availableFemaleVoices={GEMINI_FEMALE_VOICES.map((v) => ({
              voiceURI: v.id,
              name: v.labelBn,
            }))}
            selectedVoiceURI={activeGeminiVoice.id}
            onSelectVoice={(voiceURI) =>
              setSettings((prev) => ({ ...prev, selectedVoiceURI: voiceURI }))
            }
            onToggleHandsFree={handleToggleHandsFree}
            onOrbClick={() => {
              if (settings.isPaused) return;
              if (speechSupported) {
                toggleListening();
              } else {
                setActiveTab('chat');
              }
            }}
            onStopSpeaking={stopSpeaking}
            onReplayVoice={(replyText) => {
              void speakText(replyText);
            }}
            weather={weather}
            weatherLoading={weatherLoading}
            onRefreshWeather={() => {
              if (typeof navigator !== 'undefined' && navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                  (pos) => {
                    setSettings((prev) => ({
                      ...prev,
                      lat: pos.coords.latitude,
                      lon: pos.coords.longitude,
                      city: 'বর্তমান অবস্থান',
                    }));
                    void fetchWeather(
                      pos.coords.latitude,
                      pos.coords.longitude,
                      'বর্তমান অবস্থান'
                    );
                  },
                  () => {
                    void fetchWeather();
                  }
                );
              } else {
                void fetchWeather();
              }
            }}
            mood={settings.mood}
            onChangeMood={(nextMood) =>
              setSettings((prev) => ({ ...prev, mood: nextMood }))
            }
            memories={memories}
            pendingTasksCount={pendingTasksCount}
            financeBalance={financeSummary.balance}
            recentMessages={messages}
            onQuickSend={async (text) => {
              setActiveTab('chat');
              await handleSendMessage(text);
            }}
            onNavigate={setActiveTab}
            onOpenMusic={() => setMusicOpen(true)}
            onOpenNote={() => setNoteOpen(true)}
            onOpenScan={() => setScanOpen(true)}
          />
        )}

        {activeTab === 'chat' && (
          <ChatView
            messages={messages}
            isPaused={settings.isPaused}
            isThinking={isThinking}
            isListening={isListening}
            isLoadingVoice={isLoadingVoice}
            voiceStatusMessage={voiceStatusMessage}
            speechSupported={speechSupported}
            voiceReplyEnabled={settings.voiceReplyEnabled}
            handsFreeVoiceMode={settings.handsFreeVoiceMode}
            webSearchEnabled={settings.webSearchEnabled}
            offlineMode={settings.offlineMode}
            activeModel={settings.aiModel}
            availableFemaleVoices={GEMINI_FEMALE_VOICES.map((v) => ({
              voiceURI: v.id,
              name: v.labelBn,
              lang: 'bn-BD',
            }))}
            selectedVoiceURI={activeGeminiVoice.id}
            activeVoiceName={activeVoiceName}
            onSelectVoice={(voiceURI) =>
              setSettings((prev) => ({ ...prev, selectedVoiceURI: voiceURI }))
            }
            onToggleVoiceReply={() =>
              setSettings((prev) => ({
                ...prev,
                voiceReplyEnabled: !prev.voiceReplyEnabled,
              }))
            }
            onToggleHandsFree={handleToggleHandsFree}
            onToggleWebSearch={() =>
              setSettings((prev) => ({
                ...prev,
                webSearchEnabled: !prev.webSearchEnabled,
              }))
            }
            onToggleListening={toggleListening}
            onSendMessage={handleSendMessage}
            onReplayVoice={(replyText) => {
              void speakText(replyText);
            }}
            onClearChat={handleClearChat}
            memoriesCount={memories.length}
            onOpenMemories={() => setActiveTab('memories')}
          />
        )}

        {activeTab === 'memories' && (
          <MemoriesView
            memories={memories}
            isPaused={settings.isPaused}
            onAddMemory={handleAddMemory}
            onUpdateMemory={handleUpdateMemory}
            onDeleteMemory={handleDeleteMemory}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
            onExportEncrypted={handleExportEncrypted}
            onImportEncrypted={handleImportEncrypted}
          />
        )}

        {activeTab === 'life' && (
          <LifeManagerView
            isPaused={settings.isPaused}
            tasks={tasks}
            finances={finances}
            onAddTask={(title, category, dueAt) => {
              const item: LifeTask = {
                id: createId('tsk'),
                title,
                category,
                dueAt,
                completed: false,
                createdAt: new Date().toISOString(),
              };
              setTasks((prev) => [item, ...prev]);
              appendLog('life_task', `নতুন কাজ/রিমাইন্ডার: ${title}`);
            }}
            onToggleTask={(id) => {
              setTasks((prev) =>
                prev.map((t) =>
                  t.id === id ? { ...t, completed: !t.completed } : t
                )
              );
            }}
            onDeleteTask={(id) => {
              setTasks((prev) => prev.filter((t) => t.id !== id));
            }}
            onAddFinance={(type, amount, category, note) => {
              const entry: FinanceEntry = {
                id: createId('fin'),
                type,
                amount,
                category,
                note,
                date: new Date().toISOString().slice(0, 10),
                createdAt: new Date().toISOString(),
              };
              setFinances((prev) => [entry, ...prev]);
              appendLog(
                'finance',
                `${type === 'income' ? 'আয়' : 'খরচ'} ৳${amount} যোগ হয়েছে`,
                note
              );
            }}
            onDeleteFinance={(id) => {
              setFinances((prev) => prev.filter((f) => f.id !== id));
            }}
          />
        )}

        {activeTab === 'controls' && (
          <ControlsAndLogView
            settings={settings}
            onUpdateSettings={(patch) =>
              setSettings((prev) => ({ ...prev, ...patch }))
            }
            onTogglePause={handleTogglePause}
            activityLog={activityLog}
            onClearLog={() => setActivityLog([])}
            onLogActivity={appendLog}
            automations={automations}
            onRunAutomation={handleRunAutomation}
            onToggleAutomation={(id) =>
              setAutomations((prev) =>
                prev.map((r) =>
                  r.id === id ? { ...r, enabled: !r.enabled } : r
                )
              )
            }
            onAddAutomation={(name, description, steps) => {
              const rule: AutomationRule = {
                id: createId('auto'),
                name,
                description,
                triggerLabel: 'কাস্টম অটোমেশন',
                steps,
                enabled: true,
                requiresConfirmation: false,
              };
              setAutomations((prev) => [rule, ...prev]);
              appendLog('automation', `নতুন অটোমেশন তৈরি: ${name}`);
            }}
            onDeleteAutomation={(id) =>
              setAutomations((prev) => prev.filter((r) => r.id !== id))
            }
            customSkills={customSkills}
            onAddSkill={(name, description, instruction) => {
              const skill: CustomSkill = {
                id: createId('sk'),
                name,
                description,
                instruction,
                enabled: true,
              };
              setCustomSkills((prev) => [skill, ...prev]);
              appendLog('security', `নতুন স্কিল যুক্ত: ${name}`);
            }}
            onToggleSkill={(id) =>
              setCustomSkills((prev) =>
                prev.map((s) =>
                  s.id === id ? { ...s, enabled: !s.enabled } : s
                )
              )
            }
            onDeleteSkill={(id) =>
              setCustomSkills((prev) => prev.filter((s) => s.id !== id))
            }
            onExecuteAndroidCommand={handleExecuteAndroidCommand}
          />
        )}
      </main>

      <MobileBottomNav activeTab={activeTab} onSelectTab={setActiveTab} />

      <QuickNoteModal
        open={noteOpen}
        isPaused={settings.isPaused}
        onClose={() => setNoteOpen(false)}
        onSaveNote={(title, content) => {
          handleAddMemory('note', title, content);
        }}
      />

      <MusicPlayerModal
        open={musicOpen}
        onClose={() => setMusicOpen(false)}
      />

      <ScanImageModal
        open={scanOpen}
        isPaused={settings.isPaused}
        onClose={() => setScanOpen(false)}
        onAnalyzeImage={async (base64, mimeType, previewUrl, question) => {
          setActiveTab('chat');
          await handleSendMessage(question, {
            base64,
            mimeType,
            name: 'scan-image',
            previewUrl,
            isImage: true,
          });
        }}
      />
    </div>
  );
}
