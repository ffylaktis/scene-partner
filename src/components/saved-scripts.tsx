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
import { Trash2, BookOpen } from "lucide-react";
import { toast } from "sonner";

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

  function handleDelete(id: string, title: string) {
    removeFromLibrary(id);
    setScripts(getLibrary());
    toast.success(`"${title}" deleted`);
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
              aria-label={`Load script: ${saved.script.title}`}
            >
              <BookOpen className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <div>
                <p className="font-medium">{saved.script.title}</p>
                <p className="text-xs text-muted-foreground">
                  {saved.script.characters.join(", ")} &middot;{" "}
                  {saved.script.beats.length} lines &middot;{" "}
                  {new Date(saved.savedAt).toLocaleDateString()}
                </p>
              </div>
            </button>
            <AlertDialog>
              <AlertDialogTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="shrink-0 opacity-0 group-hover:opacity-100"
                    aria-label={`Delete script: ${saved.script.title}`}
                  />
                }
              >
                <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete script?</AlertDialogTitle>
                  <AlertDialogDescription>
                    &ldquo;{saved.script.title}&rdquo; will be permanently removed from your library.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    onClick={() => handleDelete(saved.id, saved.script.title)}
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
