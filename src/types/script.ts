export interface ScriptBeat {
  id: string;
  character: string;
  line: string;
  stageDirection?: string;
  silenceDelay?: number; // seconds to wait after actor finishes speaking (per-line override)
}

export interface ParsedScript {
  title: string;
  characters: string[];
  beats: ScriptBeat[];
  language?: string; // BCP 47 language tag, e.g. "en-US", "es-ES", "fr-FR"
  characterVoices?: Record<string, string>; // character name → TTS voice id
}

export const TTS_VOICES = [
  { id: "alloy", label: "Alloy" },
  { id: "echo", label: "Echo" },
  { id: "fable", label: "Fable" },
  { id: "onyx", label: "Onyx" },
  { id: "nova", label: "Nova" },
  { id: "shimmer", label: "Shimmer" },
] as const;

export const SUPPORTED_LANGUAGES = [
  { code: "en-US", label: "English" },
  { code: "es-ES", label: "Spanish" },
  { code: "fr-FR", label: "French" },
  { code: "de-DE", label: "German" },
  { code: "it-IT", label: "Italian" },
  { code: "pt-BR", label: "Portuguese" },
  { code: "ja-JP", label: "Japanese" },
  { code: "ko-KR", label: "Korean" },
  { code: "zh-CN", label: "Chinese (Simplified)" },
  { code: "ru-RU", label: "Russian" },
  { code: "ar-SA", label: "Arabic" },
  { code: "hi-IN", label: "Hindi" },
  { code: "el-GR", label: "Greek" },
] as const;

export type TTSMode = "browser" | "ai";

export type RehearsalStatus =
  | "playing"
  | "waiting-for-actor"
  | "paused"
  | "finished";
