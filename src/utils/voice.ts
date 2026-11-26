export interface GeminiFemaleVoiceOption {
  id: 'Aoede' | 'Kore' | 'Leda' | 'Zephyr';
  labelBn: string;
}

export const GEMINI_FEMALE_VOICES: GeminiFemaleVoiceOption[] = [
  { id: 'Aoede', labelBn: 'মুন্নি · মিষ্টি ও কোমল কণ্ঠ (Aoede)' },
  { id: 'Kore', labelBn: 'মুন্নি · স্পষ্ট ও আন্তরিক কণ্ঠ (Kore)' },
  { id: 'Leda', labelBn: 'মুন্নি · আদুরে ও নরম কণ্ঠ (Leda)' },
  { id: 'Zephyr', labelBn: 'মুন্নি · প্রাণবন্ত ও মধুর কণ্ঠ (Zephyr)' },
];

const EXPLICIT_MALE_REGEX =
  /\b(male|man|boy)\b|bashkar|prabhat|hemant|madhur|rishi|david|mark|george|daniel|james/i;

// Strictly check only the specified female identifiers so no male/ambiguous voice is ever used.
const EXPLICIT_FEMALE_REGEX = /\b(female|woman)\b|priya|heera|zira/i;

/**
 * Only returns a browser voice if its name explicitly contains the specified female
 * indicators ("female", "woman", "priya", "heera", "zira") and never any male indicator.
 * Returns null if no verified female voice exists.
 */
export function pickExplicitFemaleBrowserVoice(
  allVoices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  const explicitFemaleVoices = allVoices.filter((v) => {
    const combined = `${v.name} ${v.voiceURI}`;
    if (EXPLICIT_MALE_REGEX.test(combined)) return false;
    return EXPLICIT_FEMALE_REGEX.test(combined);
  });

  if (explicitFemaleVoices.length === 0) return null;

  const score = (v: SpeechSynthesisVoice): number => {
    const lang = (v.lang || '').toLowerCase();
    let s = 0;
    if (lang.startsWith('bn-bd')) s += 100;
    else if (lang.startsWith('bn')) s += 80;
    else if (lang.startsWith('hi-in')) s += 30;
    else if (lang.startsWith('en-in') || lang.startsWith('en-us')) s += 20;
    return s;
  };

  return [...explicitFemaleVoices].sort((a, b) => score(b) - score(a))[0] ?? null;
}

/**
 * Converts a Base64-encoded WAV/audio payload from `/api/tts` into an Object URL
 * backed by a Blob so HTMLAudioElement plays cleanly across Desktop, Mobile Chrome,
 * and Android WebView without hitting data-URI length caps.
 */
export function base64ToAudioBlobUrl(
  base64Data: string,
  mimeType = 'audio/wav'
): string {
  const binaryStr = window.atob(base64Data);
  const len = binaryStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}
