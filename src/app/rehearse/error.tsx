"use client";

import { Button } from "@/components/ui/button";

export default function RehearsalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4 text-center">
      <h2 className="text-xl font-semibold">Something went wrong</h2>
      <p className="text-sm text-muted-foreground">
        The rehearsal encountered an error. You can try again or go back to your script.
      </p>
      <div className="flex gap-3">
        <Button variant="outline" onClick={reset}>
          Try Again
        </Button>
        <Button onClick={() => (window.location.href = "/review")}>
          Back to Script
        </Button>
      </div>
    </main>
  );
}
