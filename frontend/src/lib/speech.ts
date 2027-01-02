import type { Language } from './api';

export interface SpeechResult {
  ok: boolean;
  reason?: string;
}

export type SpeechLangCode = 'ja-JP' | 'ko-KR';

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    'SpeechSynthesisUtterance' in window
  );
}

export function getSpeechLang(language: Language): SpeechLangCode {
  return language === 'JA' ? 'ja-JP' : 'ko-KR';
}

export function hasJapaneseVoice(): boolean {
  if (!isSpeechSupported()) {
    return false;
  }
  const voices = window.speechSynthesis.getVoices();
  return voices.some((voice) => voice.lang.toLowerCase().startsWith('ja'));
}

export function subscribeVoicesChanged(callback: () => void): () => void {
  if (!isSpeechSupported()) {
    return () => {};
  }
  const synth = window.speechSynthesis;
  synth.addEventListener?.('voiceschanged', callback);
  return () => {
    synth.removeEventListener?.('voiceschanged', callback);
  };
}

export function speakText(text: string, lang: SpeechLangCode, rate = 0.85): SpeechResult {
  if (!isSpeechSupported()) {
    return {
      ok: false,
      reason: 'Trình duyệt trên thiết bị này chưa hỗ trợ phát âm tự động (Web Speech API).',
    };
  }

  try {
    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = rate;

    const prefix = lang.slice(0, 2).toLowerCase();
    const voices = synth.getVoices();
    const matchedVoice =
      voices.find((voice) => voice.lang.toLowerCase() === lang.toLowerCase()) ??
      voices.find((voice) => voice.lang.toLowerCase().startsWith(prefix));
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    synth.speak(utterance);
    return { ok: true };
  } catch {
    return {
      ok: false,
      reason: 'Không phát được âm thanh trên thiết bị này.',
    };
  }
}

export function speakJapanese(text: string, rate = 0.85): SpeechResult {
  return speakText(text, 'ja-JP', rate);
}
