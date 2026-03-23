export interface ScriptBeat {
  id: string;
  character: string;
  line: string;
  stageDirection?: string;
}

export interface ParsedScript {
  title: string;
  characters: string[];
  beats: ScriptBeat[];
}

export type TTSMode = "browser" | "ai";

export type RehearsalStatus =
  | "playing"
  | "waiting-for-actor"
  | "paused"
  | "finished";
