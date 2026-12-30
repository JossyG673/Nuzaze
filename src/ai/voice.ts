/**
 * Module 6 — voice capability helpers.
 *
 * The app never records audio. Speech recognition is delegated to the device's
 * speech engine (which may require a network connection on some platforms —
 * the UI says so). Speech synthesis is the device's TTS engine. No audio is
 * written to storage and recognition stops when the screen unmounts.
 */

export interface VoiceCapability {
  recognition: boolean;
  synthesis: boolean;
  reason: string;
  amharicVoice: boolean;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: { transcript: string };
  length: number;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: { length: number; [index: number]: SpeechRecognitionResultLike };
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}

type RecognitionCtor = new () => SpeechRecognitionLike;

function recognitionCtor(): RecognitionCtor | null {
  const scope = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

export function detectVoiceCapability(): VoiceCapability {
  if (typeof window === 'undefined') {
    return { recognition: false, synthesis: false, reason: 'no-window', amharicVoice: false };
  }
  const recognition = Boolean(recognitionCtor());
  const synthesis = typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance !== 'undefined';
  const amharicVoice =
    synthesis && (window.speechSynthesis.getVoices?.() ?? []).some((voice) => voice.lang?.toLowerCase().startsWith('am'));
  const reason = !recognition && !synthesis ? 'none' : !recognition ? 'no-recognition' : !synthesis ? 'no-synthesis' : 'ok';
  return { recognition, synthesis, reason, amharicVoice };
}

export function createRecognition(language: 'am' | 'en'): SpeechRecognitionLike | null {
  const Ctor = recognitionCtor();
  if (!Ctor) return null;
  const instance = new Ctor();
  instance.lang = language === 'am' ? 'am-ET' : 'en-US';
  instance.continuous = false;
  instance.interimResults = true;
  instance.maxAlternatives = 1;
  return instance;
}

export function pickSpeechVoice(language: 'am' | 'en'): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices?.() ?? [];
  const exact = voices.find((voice) => voice.lang?.toLowerCase() === (language === 'am' ? 'am-et' : 'en-us'));
  if (exact) return exact;
  const prefix = voices.find((voice) => voice.lang?.toLowerCase().startsWith(language));
  if (prefix) return prefix;
  return language === 'am' ? voices.find((voice) => voice.default) ?? null : null;
}

export interface SpeakResult {
  ok: boolean;
  warning?: string;
  reason?: string;
}

export function speak(text: string, language: 'am' | 'en', onEnd?: () => void): SpeakResult {
  if (typeof window === 'undefined' || !window.speechSynthesis || typeof window.SpeechSynthesisUtterance === 'undefined') {
    return { ok: false, reason: 'synthesis-unavailable' };
  }
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, reason: 'empty' };
  window.speechSynthesis.cancel();
  const utterance = new window.SpeechSynthesisUtterance(trimmed);
  utterance.lang = language === 'am' ? 'am-ET' : 'en-US';
  const voice = pickSpeechVoice(language);
  if (voice) utterance.voice = voice;
  utterance.rate = 0.95;
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();
  window.speechSynthesis.speak(utterance);
  return {
    ok: true,
    warning:
      language === 'am' && !voice
        ? 'በመሣሪያህ ላይ የአማርኛ ድምፅ አልተገኘም፤ አነባበቡ ትክክል ላይሆን ይችላል።'
        : undefined,
  };
}

export function pauseSpeaking(): void {
  if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.pause();
}

export function resumeSpeaking(): void {
  if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.resume();
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel();
}
