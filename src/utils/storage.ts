import {
  ActivityLogEntry,
  AutomationRule,
  ChatMessage,
  CustomSkill,
  FinanceEntry,
  LifeTask,
  MemoryCategory,
  MemoryItem,
  MoodId,
  MunniSettings,
} from '../types/munni';

const KEYS = {
  MEMORIES: 'munni_memories_v1',
  ACTIVITY: 'munni_activity_log_v1',
  CHAT: 'munni_chat_v1',
  SETTINGS: 'munni_settings_v1',
  TASKS: 'munni_tasks_v1',
  FINANCES: 'munni_finances_v1',
  AUTOMATIONS: 'munni_automations_v1',
  SKILLS: 'munni_skills_v1',
  VOICE_DEFAULT_MIGRATED: 'munni_voice_default_v2',
  SWEET_VOICE_MIGRATED: 'munni_aoede_voice_v4',
};

export const CATEGORY_META: Record<
  MemoryCategory,
  { labelBn: string; labelEn: string; accentClass: string }
> = {
  preference: {
    labelBn: 'পছন্দ-অপছন্দ',
    labelEn: 'Preference',
    accentClass: 'text-cyan-300 border-cyan-500/25 bg-cyan-500/10',
  },
  fact: {
    labelBn: 'ব্যক্তিগত তথ্য',
    labelEn: 'Personal Fact',
    accentClass: 'text-sky-300 border-sky-500/25 bg-sky-500/10',
  },
  routine: {
    labelBn: 'দৈনন্দিন রুটিন',
    labelEn: 'Routine',
    accentClass: 'text-teal-300 border-teal-500/25 bg-teal-500/10',
  },
  plan: {
    labelBn: 'পরিকল্পনা ও রিমাইন্ডার',
    labelEn: 'Plan & Reminder',
    accentClass: 'text-indigo-300 border-indigo-500/25 bg-indigo-500/10',
  },
  note: {
    labelBn: 'নোট ও ডায়েরি',
    labelEn: 'Note & Journal',
    accentClass: 'text-amber-300 border-amber-500/25 bg-amber-500/10',
  },
};

export const MOOD_OPTIONS: Array<{
  id: MoodId;
  labelBn: string;
  labelEn: string;
  munniNote: string;
}> = [
  {
    id: 'happy',
    labelBn: 'খুশি',
    labelEn: 'Happy',
    munniNote: 'জান, তোমাকে খুশি দেখে আমারও ভীষণ ভালো লাগছে!',
  },
  {
    id: 'calm',
    labelBn: 'শান্ত',
    labelEn: 'Calm',
    munniNote: 'জান, শান্ত মনে সুন্দর করে সব কাজ গুছিয়ে নেওয়া যায়।',
  },
  {
    id: 'busy',
    labelBn: 'ব্যস্ত',
    labelEn: 'Busy',
    munniNote: 'ব্যস্ত থেকো না জান, আমি আছি তো তোমার কাজ গুছিয়ে দিতে।',
  },
  {
    id: 'tired',
    labelBn: 'ক্লান্ত',
    labelEn: 'Tired',
    munniNote: 'জান, একটু বিশ্রাম নাও। সব চাপ আমার ওপর ছেড়ে দাও।',
  },
  {
    id: 'excited',
    labelBn: 'উৎসাহী',
    labelEn: 'Excited',
    munniNote: 'দারুণ জান! চলো আজ নতুন কিছু করে ফেলি।',
  },
];

export const DEFAULT_SETTINGS: MunniSettings = {
  isPaused: false,
  voiceReplyEnabled: true,
  handsFreeVoiceMode: false,
  selectedVoiceURI: 'Aoede',
  mood: 'calm',
  city: 'ঢাকা',
  lat: 23.8103,
  lon: 90.4125,
  aiModel: 'gemini-4-hydrogen',
  webSearchEnabled: true,
  offlineMode: false,
  wakeWordEnabled: false,
  wakeWordPhrase: 'মুন্নি',
  termuxBridgeUrl: '',
  termuxBridgeToken: '',
};

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function getStarterMemories(): MemoryItem[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'mem_starter_nickname',
      category: 'preference',
      key: 'ডাকনাম ও সম্পর্ক',
      content: 'মুন্নি সবসময় আমাকে আদর ও ভালোবাসা দিয়ে "জান" বলে ডাকবে, কখনো আনুষ্ঠানিক সম্ভাষণ বা Hello বলবে না।',
      source: 'manual',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'mem_starter_language',
      category: 'preference',
      key: 'কথোপকথনের ভাষা',
      content: 'সবসময় শুধুমাত্র সহজ, আন্তরিক বাংলা ভাষায় কথা বলবে; অনুবাদ বা অন্য ভাষায় বলতে না বললে ইংরেজি বা হিন্দি ব্যবহার করবে না।',
      source: 'manual',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function getInitialChatMessages(): ChatMessage[] {
  return [
    {
      id: 'msg_welcome_munni',
      role: 'assistant',
      text: 'জান কেমন আছো? আমি মুন্নি — তোমার পার্সোনাল AI বন্ধু ও সহকারী। বলো জান, আজ কী করতে চাও বা কী মনে রাখতে হবে?',
      timestamp: new Date().toISOString(),
    },
  ];
}

export function loadMemories(): MemoryItem[] {
  try {
    const raw = localStorage.getItem(KEYS.MEMORIES);
    if (!raw) {
      const starter = getStarterMemories();
      localStorage.setItem(KEYS.MEMORIES, JSON.stringify(starter));
      return starter;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return getStarterMemories();
    let updated = false;
    const migrated = parsed.map((item: MemoryItem) => {
      if (
        item?.id === 'mem_starter_language' &&
        typeof item.content === 'string' &&
        item.content.includes('প্রয়োজন হলে ইংরেজিও')
      ) {
        updated = true;
        return {
          ...item,
          content:
            'সবসময় শুধুমাত্র সহজ, আন্তরিক বাংলা ভাষায় কথা বলবে; অনুবাদ বা অন্য ভাষায় বলতে না বললে ইংরেজি বা হিন্দি ব্যবহার করবে না।',
          updatedAt: new Date().toISOString(),
        };
      }
      return item;
    });
    if (updated) {
      localStorage.setItem(KEYS.MEMORIES, JSON.stringify(migrated));
    }
    return migrated;
  } catch {
    return getStarterMemories();
  }
}

export function saveMemories(memories: MemoryItem[]): void {
  try {
    localStorage.setItem(KEYS.MEMORIES, JSON.stringify(memories));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadActivityLog(): ActivityLogEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.ACTIVITY);
    if (!raw) {
      const initial: ActivityLogEntry[] = [
        {
          id: createId('act'),
          type: 'memory_add',
          summary: 'প্রাথমিক স্মৃতি সক্রিয় হয়েছে',
          detail: 'মুন্নির সাথে জানের পার্সোনাল মেমোরি ভল্ট তৈরি করা হয়েছে।',
          timestamp: new Date().toISOString(),
        },
      ];
      localStorage.setItem(KEYS.ACTIVITY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveActivityLog(entries: ActivityLogEntry[]): void {
  try {
    localStorage.setItem(KEYS.ACTIVITY, JSON.stringify(entries.slice(0, 200)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadChatMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(KEYS.CHAT);
    if (!raw) {
      const initial = getInitialChatMessages();
      localStorage.setItem(KEYS.CHAT, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : getInitialChatMessages();
  } catch {
    return getInitialChatMessages();
  }
}

export function saveChatMessages(messages: ChatMessage[]): void {
  try {
    localStorage.setItem(KEYS.CHAT, JSON.stringify(messages.slice(-100)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSettings(): MunniSettings {
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    if (!raw) {
      localStorage.setItem(KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
      localStorage.setItem(KEYS.VOICE_DEFAULT_MIGRATED, '1');
      localStorage.setItem(KEYS.SWEET_VOICE_MIGRATED, '1');
      return DEFAULT_SETTINGS;
    }
    const merged: MunniSettings = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    let settingsChanged = false;
    if ((merged.aiModel as string) === 'gemini-2.5-flash' || !merged.aiModel) {
      merged.aiModel = 'gemini-4-hydrogen';
      settingsChanged = true;
    }
    if (!localStorage.getItem(KEYS.VOICE_DEFAULT_MIGRATED)) {
      merged.voiceReplyEnabled = true;
      localStorage.setItem(KEYS.VOICE_DEFAULT_MIGRATED, '1');
      settingsChanged = true;
    }
    if (!localStorage.getItem(KEYS.SWEET_VOICE_MIGRATED)) {
      merged.selectedVoiceURI = 'Aoede';
      localStorage.setItem(KEYS.SWEET_VOICE_MIGRATED, '1');
      settingsChanged = true;
    }
    if (settingsChanged) {
      localStorage.setItem(KEYS.SETTINGS, JSON.stringify(merged));
    }
    return merged;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: MunniSettings): void {
  try {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function loadLifeTasks(): LifeTask[] {
  try {
    const raw = localStorage.getItem(KEYS.TASKS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLifeTasks(tasks: LifeTask[]): void {
  try {
    localStorage.setItem(KEYS.TASKS, JSON.stringify(tasks));
  } catch {
    // Ignore
  }
}

export function loadFinances(): FinanceEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.FINANCES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveFinances(entries: FinanceEntry[]): void {
  try {
    localStorage.setItem(KEYS.FINANCES, JSON.stringify(entries));
  } catch {
    // Ignore
  }
}

export function getStarterAutomations(): AutomationRule[] {
  return [
    {
      id: 'auto_night_saver',
      name: 'রাতের শান্ত ও ব্যাটারি সেভার রুটিন',
      description: 'ব্রাইটনেস কমানো, ব্লুটুথ বন্ধ করা এবং পরদিনের কাজের তালিকা পড়া।',
      triggerLabel: 'ম্যানুয়াল বা ভয়েস কমান্ড',
      steps: [
        'su -c "settings put system screen_brightness 35"',
        'su -c "svc bluetooth disable"',
        'আগামী দিনের পেন্ডিং রিমাইন্ডার চেক',
      ],
      enabled: true,
      requiresConfirmation: false,
    },
    {
      id: 'auto_morning_briefing',
      name: 'সকালের স্মার্ট ব্রিফিং',
      description: 'ওয়াই-ফাই চালু করে আজকের তারিখ, আবহাওয়া, ও পেন্ডিং টাস্ক জানানো।',
      triggerLabel: 'সকালের রুটিন',
      steps: [
        'su -c "svc wifi enable"',
        'আজকের আবহাওয়া ও জরুরি কাজের তালিকা সংগ্রহ',
      ],
      enabled: true,
      requiresConfirmation: false,
    },
  ];
}

export function loadAutomations(): AutomationRule[] {
  try {
    const raw = localStorage.getItem(KEYS.AUTOMATIONS);
    if (!raw) {
      const initial = getStarterAutomations();
      localStorage.setItem(KEYS.AUTOMATIONS, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : getStarterAutomations();
  } catch {
    return getStarterAutomations();
  }
}

export function saveAutomations(rules: AutomationRule[]): void {
  try {
    localStorage.setItem(KEYS.AUTOMATIONS, JSON.stringify(rules));
  } catch {
    // Ignore
  }
}

export function getStarterSkills(): CustomSkill[] {
  return [
    {
      id: 'skill_code_debug',
      name: 'কোড ও ডিবাগিং এক্সপার্ট',
      description: 'যেকোনো প্রোগ্রামিং কোড লেখা, বাগ খোঁজা ও পরিষ্কার ব্যাখ্যা।',
      instruction:
        'When the user asks about code, debugging, or scripts (including Termux/Android/Web), provide clean, production-ready code with clear Bengali explanation.',
      enabled: true,
    },
    {
      id: 'skill_finance_coach',
      name: 'ব্যক্তিগত আয়-ব্যয় বিশ্লেষক',
      description: 'খরচ ও আয়ের হিসাব স্বয়ংক্রিয়ভাবে নোট করা এবং সঞ্চয়ের পরামর্শ দেওয়া।',
      instruction:
        'Whenever the user mentions spending or earning money, extract it cleanly into newFinances and give supportive budgeting advice in Bengali.',
      enabled: true,
    },
  ];
}

export function loadCustomSkills(): CustomSkill[] {
  try {
    const raw = localStorage.getItem(KEYS.SKILLS);
    if (!raw) {
      const initial = getStarterSkills();
      localStorage.setItem(KEYS.SKILLS, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : getStarterSkills();
  } catch {
    return getStarterSkills();
  }
}

export function saveCustomSkills(skills: CustomSkill[]): void {
  try {
    localStorage.setItem(KEYS.SKILLS, JSON.stringify(skills));
  } catch {
    // Ignore
  }
}

export function getWarmBengaliGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) {
    return 'শুভ সকাল, জান কেমন আছো?';
  }
  if (hour >= 12 && hour < 16) {
    return 'শুভ দুপুর জান, খাওয়া-দাওয়া হয়েছে তো?';
  }
  if (hour >= 16 && hour < 19) {
    return 'শুভ বিকেল জান, আমি আছি তোমার সাথে';
  }
  if (hour >= 19 && hour < 23) {
    return 'শুভ সন্ধ্যা জান, আজকের দিনটা কেমন গেল?';
  }
  return 'এত রাতে জেগে আছো জান? বলো কী ভাবছো';
}

export function formatBengaliTime(isoString: string): string {
  try {
    return new Date(isoString).toLocaleTimeString('bn-BD', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function formatBengaliDate(date: Date = new Date()): {
  dayName: string;
  fullDate: string;
  isoDate: string;
} {
  const dayName = date.toLocaleDateString('bn-BD', { weekday: 'long' });
  const fullDate = date.toLocaleDateString('bn-BD', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const isoDate = date.toISOString().slice(0, 10);
  return { dayName, fullDate, isoDate };
}

export function normalizeCategory(val: string): MemoryCategory {
  const allowed: MemoryCategory[] = ['preference', 'fact', 'routine', 'plan', 'note'];
  return allowed.includes(val as MemoryCategory)
    ? (val as MemoryCategory)
    : 'fact';
}

export function parseMemoryImportJson(rawJson: string): MemoryItem[] {
  const parsed = JSON.parse(rawJson);
  const list = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.memories)
    ? parsed.memories
    : null;

  if (!list) {
    throw new Error('JSON ফাইলে বৈধ মেমোরি তালিকা পাওয়া যায়নি।');
  }

  const now = new Date().toISOString();
  const sanitized: MemoryItem[] = [];

  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const key = String(item.key ?? '').trim();
    const content = String(item.content ?? '').trim();
    if (!key || !content) continue;

    sanitized.push({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : createId('mem'),
      category: normalizeCategory(String(item.category ?? 'fact')),
      key,
      content,
      source: item.source === 'auto' ? 'auto' : 'manual',
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : now,
      updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : now,
    });
  }

  if (sanitized.length === 0) {
    throw new Error('ইমপোর্ট করার মতো কোনো সঠিক স্মৃতি পাওয়া যায়নি।');
  }

  return sanitized;
}
