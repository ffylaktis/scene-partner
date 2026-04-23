"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ParsedScript, ScriptBeat, SUPPORTED_LANGUAGES, TTS_VOICES } from "@/types/script";
import {
  loadScript,
  saveScript,
  saveSelectedCharacter,
  saveToLibrary,
  saveLanguage,
  loadLanguage,
} from "@/lib/script-store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Trash2, Plus, Play, Timer, Loader2, ArrowLeft, Undo2 } from "lucide-react";
import { toast } from "sonner";

export default function ReviewPage() {
  const [script, setScript] = useState<ParsedScript | null>(null);
  const [selectedCharacter, setSelectedCharacter] = useState<string>("");
  const [language, setLanguage] = useState<string>("en-US");
  const undoStackRef = useRef<{ beat: ScriptBeat; index: number }[]>([]);
  const router = useRouter();

  useEffect(() => {
    const loaded = loadScript();
    if (!loaded) {
      router.push("/");
      return;
    }
    setScript(loaded);
    setLanguage(loaded.language || loadLanguage());
    if (loaded.characters.length > 0) {
      setSelectedCharacter(loaded.characters[0]);
    }
  }, [router]);

  function updateBeat(index: number, updates: Partial<ScriptBeat>) {
    if (!script) return;
    const newBeats = [...script.beats];
    newBeats[index] = { ...newBeats[index], ...updates };

    const newCharacters = [
      ...new Set(newBeats.map((b) => b.character).filter(Boolean)),
    ];
    const updated = { ...script, beats: newBeats, characters: newCharacters };
    setScript(updated);
    saveScript(updated);
  }

  function deleteBeat(index: number) {
    if (!script) return;
    const deleted = script.beats[index];
    undoStackRef.current.push({ beat: deleted, index });
    const newBeats = script.beats.filter((_, i) => i !== index);
    const newCharacters = [
      ...new Set(newBeats.map((b) => b.character).filter(Boolean)),
    ];
    const updated = { ...script, beats: newBeats, characters: newCharacters };
    setScript(updated);
    saveScript(updated);
    toast.success("Line deleted", {
      action: { label: "Undo", onClick: undoDelete },
      duration: 5000,
    });
  }

  const undoDelete = useCallback(() => {
    const entry = undoStackRef.current.pop();
    if (!entry) return;
    setScript((prev) => {
      if (!prev) return prev;
      const newBeats = [...prev.beats];
      newBeats.splice(entry.index, 0, entry.beat);
      const newCharacters = [
        ...new Set(newBeats.map((b) => b.character).filter(Boolean)),
      ];
      const updated = { ...prev, beats: newBeats, characters: newCharacters };
      saveScript(updated);
      return updated;
    });
    toast.info("Line restored");
  }, []);

  function addBeat(afterIndex: number) {
    if (!script) return;
    const newBeat: ScriptBeat = {
      id: `beat-${Date.now()}`,
      character: "",
      line: "",
    };
    const newBeats = [...script.beats];
    newBeats.splice(afterIndex + 1, 0, newBeat);
    const updated = { ...script, beats: newBeats };
    setScript(updated);
    saveScript(updated);
  }

  function startRehearsal() {
    if (!script || !selectedCharacter) return;
    const updated = { ...script, language };
    saveScript(updated);
    saveToLibrary(updated);
    saveSelectedCharacter(selectedCharacter);
    saveLanguage(language);
    toast.success("Script saved to library");
    router.push("/rehearse");
  }

  if (!script) {
    return (
      <main className="flex flex-1 flex-col p-4">
        <div className="mx-auto w-full max-w-3xl space-y-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 animate-pulse rounded bg-muted" />
            <div className="space-y-2">
              <div className="h-6 w-40 animate-pulse rounded bg-muted" />
              <div className="h-4 w-64 animate-pulse rounded bg-muted" />
            </div>
          </div>
          <div className="rounded-lg border border-border p-4 space-y-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex gap-2">
                <div className="h-8 w-28 animate-pulse rounded bg-muted" />
                <div className="h-8 flex-1 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col p-4 pb-36 sm:pb-24">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.push("/")} aria-label="Back to home">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
          <h1 className="text-2xl font-bold">Review Script</h1>
          <p className="text-sm text-muted-foreground">
            Edit the parsed script below, then pick your character.
          </p>
          </div>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              {script.title}
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                {script.beats.length} lines &middot;{" "}
                {script.characters.length} characters
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 p-4">
            {script.beats.map((beat, i) => (
              <div key={beat.id} className="group">
                <div className="flex flex-col gap-2 rounded-md p-2 hover:bg-muted/50 sm:flex-row sm:items-start">
                  <label className="sr-only" htmlFor={`char-${beat.id}`}>
                    Character name for line {i + 1}
                  </label>
                  <input
                    id={`char-${beat.id}`}
                    className="w-full shrink-0 rounded border border-border bg-transparent px-2 py-1 text-sm font-semibold sm:w-28"
                    value={beat.character}
                    onChange={(e) =>
                      updateBeat(i, { character: e.target.value })
                    }
                    placeholder="CHARACTER"
                  />
                  <label className="sr-only" htmlFor={`line-${beat.id}`}>
                    Dialogue for line {i + 1}
                  </label>
                  <textarea
                    id={`line-${beat.id}`}
                    className="flex-1 resize-none rounded border border-border bg-transparent px-2 py-1 text-sm"
                    value={beat.line}
                    onChange={(e) => updateBeat(i, { line: e.target.value })}
                    rows={1}
                    onInput={(e) => {
                      const target = e.target as HTMLTextAreaElement;
                      target.style.height = "auto";
                      target.style.height = target.scrollHeight + "px";
                    }}
                  />
                  {beat.character === selectedCharacter && (
                    <div
                      className="flex shrink-0 items-center gap-0.5 rounded border border-border px-1 text-xs"
                      title="Silence delay (seconds) — how long to wait before auto-advancing"
                    >
                      <Timer className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
                      <button
                        onClick={() => updateBeat(i, { silenceDelay: Math.max(0.5, (beat.silenceDelay ?? 2) - 0.5) })}
                        className="px-0.5 text-muted-foreground hover:text-foreground"
                        aria-label={`Decrease silence delay for line ${i + 1}`}
                      >-</button>
                      <span className="w-6 text-center">{beat.silenceDelay ?? 2}s</span>
                      <button
                        onClick={() => updateBeat(i, { silenceDelay: Math.min(10, (beat.silenceDelay ?? 2) + 0.5) })}
                        className="px-0.5 text-muted-foreground hover:text-foreground"
                        aria-label={`Increase silence delay for line ${i + 1}`}
                      >+</button>
                    </div>
                  )}
                  <AlertDialog>
                    <AlertDialogTrigger
                      render={
                        <button
                          className="shrink-0 p-1 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                          aria-label={`Delete line ${i + 1}`}
                        />
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete this line?</AlertDialogTitle>
                        <AlertDialogDescription>
                          {beat.character ? `${beat.character}'s line` : "This line"} will be removed from the script.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          variant="destructive"
                          onClick={() => deleteBeat(i)}
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                  <button
                    onClick={() => addBeat(i)}
                    className="shrink-0 p-1 text-muted-foreground opacity-0 transition-opacity hover:text-foreground group-hover:opacity-100"
                    aria-label={`Add line after line ${i + 1}`}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                {beat.stageDirection && (
                  <p className="ml-2 text-xs italic text-muted-foreground sm:ml-32">
                    {beat.stageDirection}
                  </p>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        <Separator />

        <div className="fixed bottom-0 left-0 right-0 border-t border-border bg-background p-4">
          <div className="mx-auto flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <div className="flex items-center gap-2">
              <label htmlFor="character-select" className="text-sm font-medium whitespace-nowrap">I am playing:</label>
              <Select
                value={selectedCharacter}
                onValueChange={(v) => v && setSelectedCharacter(v)}
              >
                <SelectTrigger className="w-48" id="character-select">
                  <SelectValue placeholder="Select character" />
                </SelectTrigger>
                <SelectContent>
                  {script.characters.map((char) => (
                    <SelectItem key={char} value={char}>
                      {char}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="language-select" className="text-sm font-medium whitespace-nowrap">Language:</label>
              <Select value={language} onValueChange={(v) => v && setLanguage(v)}>
                <SelectTrigger className="w-40" id="language-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <SelectItem key={lang.code} value={lang.code}>
                      {lang.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {script.characters.filter((c) => c !== selectedCharacter).length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium whitespace-nowrap">Voices:</span>
                {script.characters
                  .filter((c) => c !== selectedCharacter)
                  .map((char) => (
                    <div key={char} className="flex items-center gap-1">
                      <span className="text-xs text-muted-foreground">{char}:</span>
                      <Select
                        value={script.characterVoices?.[char] || "alloy"}
                        onValueChange={(v) => {
                          if (!v) return;
                          const updated = {
                            ...script,
                            characterVoices: { ...script.characterVoices, [char]: v },
                          };
                          setScript(updated);
                          saveScript(updated);
                        }}
                      >
                        <SelectTrigger className="h-7 w-24 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {TTS_VOICES.map((voice) => (
                            <SelectItem key={voice.id} value={voice.id}>
                              {voice.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ))}
              </div>
            )}
            <div className="hidden sm:block sm:flex-1" />
            <div className="flex items-center gap-2">
              <div className="flex flex-wrap gap-1">
                {script.characters.map((char) => (
                  <Badge
                    key={char}
                    variant={
                      char === selectedCharacter ? "default" : "secondary"
                    }
                  >
                    {char}
                  </Badge>
                ))}
              </div>
              <Button
                onClick={startRehearsal}
                disabled={!selectedCharacter}
                size="lg"
              >
                <Play className="mr-2 h-4 w-4" />
                Start Rehearsal
              </Button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
