import { ParsedScript } from "@/types/script";

const CURRENT_KEY = "scenePartner:currentScript";
const CHARACTER_KEY = "scenePartner:selectedCharacter";
const LIBRARY_KEY = "scenePartner:library";
const LANGUAGE_KEY = "scenePartner:language";
const EMAIL_KEY = "scenePartner:email";

export interface SavedScript {
  id: string;
  script: ParsedScript;
  savedAt: number;
}

// --- Current script (active session) ---

export function saveScript(script: ParsedScript) {
  localStorage.setItem(CURRENT_KEY, JSON.stringify(script));
}

export function loadScript(): ParsedScript | null {
  const raw = localStorage.getItem(CURRENT_KEY);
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

// --- Script library (persistent collection) ---

export function getLibrary(): SavedScript[] {
  const raw = localStorage.getItem(LIBRARY_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as SavedScript[];
  } catch {
    return [];
  }
}

function setLibrary(library: SavedScript[]) {
  localStorage.setItem(LIBRARY_KEY, JSON.stringify(library));
}

export function saveToLibrary(script: ParsedScript): SavedScript {
  const library = getLibrary();
  // Update if same title exists, otherwise add new
  const existing = library.findIndex((s) => s.script.title === script.title);
  const entry: SavedScript = {
    id: existing >= 0 ? library[existing].id : `script-${Date.now()}`,
    script,
    savedAt: Date.now(),
  };
  if (existing >= 0) {
    library[existing] = entry;
  } else {
    library.unshift(entry);
  }
  setLibrary(library);
  return entry;
}

export function removeFromLibrary(id: string) {
  const library = getLibrary().filter((s) => s.id !== id);
  setLibrary(library);
}

// --- Language preference ---

export function saveLanguage(lang: string) {
  localStorage.setItem(LANGUAGE_KEY, lang);
}

export function loadLanguage(): string {
  return localStorage.getItem(LANGUAGE_KEY) || "en-US";
}

// --- User email ---

export function saveEmail(email: string) {
  localStorage.setItem(EMAIL_KEY, email);
}

export function loadEmail(): string | null {
  return localStorage.getItem(EMAIL_KEY);
}
