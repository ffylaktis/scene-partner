import { ParsedScript } from "@/types/script";

const SCRIPT_KEY = "scenePartner:currentScript";
const CHARACTER_KEY = "scenePartner:selectedCharacter";

export function saveScript(script: ParsedScript) {
  localStorage.setItem(SCRIPT_KEY, JSON.stringify(script));
}

export function loadScript(): ParsedScript | null {
  const raw = localStorage.getItem(SCRIPT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ParsedScript;
  } catch {
    return null;
  }
}

export function saveSelectedCharacter(character: string) {
  localStorage.setItem(CHARACTER_KEY, character);
}

export function loadSelectedCharacter(): string | null {
  return localStorage.getItem(CHARACTER_KEY);
}
