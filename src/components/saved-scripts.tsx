"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  SavedScript,
  getLibrary,
  removeFromLibrary,
  saveScript,
} from "@/lib/script-store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trash2, BookOpen } from "lucide-react";

export function SavedScripts() {
  const [scripts, setScripts] = useState<SavedScript[]>([]);
  const router = useRouter();

  useEffect(() => {
    setScripts(getLibrary());
  }, []);

  if (scripts.length === 0) return null;

  function handleLoad(saved: SavedScript) {
    saveScript(saved.script);
    router.push("/review");
  }

  function handleDelete(id: string) {
    removeFromLibrary(id);
    setScripts(getLibrary());
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="text-xl">Saved Scripts</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {scripts.map((saved) => (
          <div
            key={saved.id}
            className="group flex items-center justify-between rounded-md border border-border p-3 transition-colors hover:bg-muted/50"
          >
            <button
              onClick={() => handleLoad(saved)}
              className="flex flex-1 items-center gap-3 text-left"
            >
              <BookOpen className="h-4 w-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="font-medium">{saved.script.title}</p>
                <p className="text-xs text-muted-foreground">
                  {saved.script.characters.join(", ")} &middot;{" "}
                  {saved.script.beats.length} lines &middot;{" "}
                  {new Date(saved.savedAt).toLocaleDateString()}
                </p>
              </div>
            </button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleDelete(saved.id)}
              className="shrink-0 opacity-0 group-hover:opacity-100"
            >
              <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
