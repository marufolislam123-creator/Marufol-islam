export type MemoryCategory = 'preference' | 'fact' | 'routine' | 'plan' | 'note';

export interface MemoryItem {
  id: string;
  category: MemoryCategory;
  key: string;
  content: string;
  source: 'auto' | 'manual';
  createdAt: string;
  updatedAt: string;
}

export type ActivityType =
  | 'memory_add'
  | 'memory_update'
  | 'memory_delete'
  | 'memory_export'
  | 'memory_import'
  | 'kill_switch'
  | 'scan'
  | 'chat_clear'
  | 'life_task'
  | 'finance'
  | 'android_cmd'
  | 'automation'
  | 'security';

export interface ActivityLogEntry {
  id: string;
  type: ActivityType;
  summary: string;
  detail?: string;
  timestamp: string;
}

export interface ChatGroundingSource {
  title: string;
  uri: string;
}

export interface ChatAttachment {
  base64: string;
  mimeType: string;
  name: string;
  previewUrl?: string;
  isImage: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  savedMemoriesCount?: number;
  imagePreview?: string;
  attachmentName?: string;
  sources?: ChatGroundingSource[];
  isError?: boolean;
}

export type MoodId = 'happy' | 'calm' | 'busy' | 'tired' | 'excited';

export type AppTab = 'dashboard' | 'chat' | 'memories' | 'life' | 'controls';

export type OrbStatus = 'idle' | 'listening' | 'thinking' | 'speaking' | 'paused';

export type SupportedAiModel =
  | 'gemini-4-hydrogen'
  | 'gemini-3.8-flash'
  | 'gemini-3.1-flash-lite';

export interface WeatherInfo {
  temperature: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  labelBn: string;
  labelEn: string;
  kind: string;
  city: string;
  updatedAt: string;
}

export interface LifeTask {
  id: string;
  title: string;
  category: 'task' | 'alarm' | 'date' | 'routine';
  dueAt?: string;
  completed: boolean;
  notified?: boolean;
  createdAt: string;
}

export interface FinanceEntry {
  id: string;
  type: 'expense' | 'income';
  amount: number;
  category: string;
  note: string;
  date: string;
  createdAt: string;
}

export interface AutomationRule {
  id: string;
  name: string;
  description: string;
  triggerLabel: string;
  steps: string[];
  enabled: boolean;
  requiresConfirmation: boolean;
  lastRunAt?: string;
}

export interface CustomSkill {
  id: string;
  name: string;
  description: string;
  instruction: string;
  enabled: boolean;
}

export interface MunniSettings {
  isPaused: boolean;
  voiceReplyEnabled: boolean;
  handsFreeVoiceMode: boolean;
  selectedVoiceURI: string;
  mood: MoodId;
  city: string;
  lat: number;
  lon: number;
  aiModel: SupportedAiModel;
  webSearchEnabled: boolean;
  offlineMode: boolean;
  wakeWordEnabled: boolean;
  wakeWordPhrase: string;
  termuxBridgeUrl: string;
  termuxBridgeToken: string;
}
