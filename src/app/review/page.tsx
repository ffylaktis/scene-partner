"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ParsedScript, ScriptBeat } from "@/types/script";
import {
  loadScript,
  saveScript,
  saveSelectedCharacter,
  saveToLibrary,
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
import { Trash2, Plus, Play, Timer } from "lucide-react";

export default function ReviewPage() {
  const [script, setScript] = useState<ParsedScript | null>(null);
  const [selectedCharacter, setSelectedCharacter] = useState<string>("");
  const router = useRouter();

  useEffect(() => {
    const loaded = loadScript();
    if (!loaded) {
      router.push("/");
      return;
    }
    setScript(loaded);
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
    const newBeats = script.beats.filter((_, i) => i !== index);
    const newCharacters = [
      ...new Set(newBeats.map((b) => b.character).filter(Boolean)),
    ];
    const updated = { ...script, beats: newBeats, characters: newCharacters };
    setScript(updated);
    saveScript(updated);
  }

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
    saveScript(script);
    saveToLibrary(script);
    saveSelectedCharacter(selectedCharacter);
    router.push("/rehearse");
  }

  if (!script) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col p-4 pb-24">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Review Script</h1>
          <p className="text-sm text-muted-foreground">
            Edit the parsed script below, then pick your character.
          </p>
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
                <div className="flex items-start gap-2 rounded-md p-2 hover:bg-muted/50">
                  <input
                    className="w-28 shrink-0 rounded border border-border bg-transparent px-2 py-1 text-sm font-semibold"
                    value={beat.character}
                    onChange={(e) =>
                      updateBeat(i, { character: e.target.value })
                    }
                    placeholder="CHARACTER"
                  />
                  <textarea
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
                    <div className="flex shrink-0 items-center gap-0.5 rounded border border-border px-1 text-xs opacity-0 group-hover:opacity-100 transition-opacity" title="Silence delay (seconds)">
                      <Timer className="h-3 w-3 text-muted-foreground" />
                      <button
                        onClick={() => updateBeat(i, { silenceDelay: Math.max(0.5, (beat.silenceDelay ?? 2) - 0.5) })}
                        className="px-0.5 text-muted-foreground hover:text-foreground"
                      >-</button>
                      <span className="w-6 text-center">{beat.silenceDelay ?? 2}s</span>
                      <button
                        onClick={() => updateBeat(i, { silenceDelay: Math.min(10, (beat.silenceDelay ?? 2) + 0.5) })}
                        className="px-0.5 text-muted-foreground hover:text-foreground"
                      >+</button>
                    </div>
                  )}
                  <button
                    onClick={() => deleteBeat(i)}
                    className="shrink-0 p-1 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => addBeat(i)}
                    className="shrink-0 p-1 text-muted-foreground opacity-0 transition-opacity hover:text-foreground group-hover:opacity-100"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                {beat.stageDirection && (
                  <p className="ml-32 text-xs italic text-muted-foreground">
                    {beat.stageDirection}
                  </p>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        <Separator />

        <div className="fixed bottom-0 left-0 right-0 border-t border-border bg-background p-4">
          <div className="mx-auto flex max-w-3xl items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">I am playing:</span>
              <Select
                value={selectedCharacter}
                onValueChange={(v) => v && setSelectedCharacter(v)}
              >
                <SelectTrigger className="w-48">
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
            <div className="flex-1" />
            <div className="flex gap-2">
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
    </main>
  );
}
