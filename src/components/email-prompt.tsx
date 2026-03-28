"use client";

import { useEffect, useState } from "react";
import { loadEmail, saveEmail } from "@/lib/script-store";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Mail } from "lucide-react";

export function EmailPrompt() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loadEmail()) {
      setOpen(true);
    }
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Please enter a valid email address.");
      return;
    }
    saveEmail(trimmed);
    setOpen(false);
    fetch("/api/collect-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: trimmed }),
    }).catch(() => {});
  }

  function handleSkip() {
    saveEmail("skipped");
    setOpen(false);
  }

  return (
    <AlertDialog open={open}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <Mail className="h-4 w-4" aria-hidden="true" />
            Stay in the loop
          </AlertDialogTitle>
          <AlertDialogDescription>
            Enter your email to get updates about new features. We won&apos;t spam you.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <form onSubmit={handleSubmit} className="flex gap-2">
          <label className="sr-only" htmlFor="email-input">Email address</label>
          <input
            id="email-input"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setError(""); }}
            className="flex-1 rounded border border-border bg-transparent px-3 py-2 text-sm"
            autoFocus
          />
          <Button type="submit" size="sm">Submit</Button>
        </form>
        {error && <p className="text-xs text-destructive">{error}</p>}
        <AlertDialogFooter>
          <button
            onClick={handleSkip}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            No thanks
          </button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
