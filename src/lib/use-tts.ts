"use client";

import { useCallback, useRef } from "react";
import { TTSMode } from "@/types/script";

const MAX_RETRIES = 2;
const RETRY_DELAY = 500;

export function useTTS(mode: TTSMode, language: string = "en-US") {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const preloadCacheRef = useRef<Map<string, Blob>>(new Map());

  async function fetchTTSWithRetry(
    text: string,
    voice: string,
    signal: AbortSignal
  ): Promise<Blob> {
    let lastError: Error | null = null;
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, voice }),
          signal,
        });
        if (!res.ok) {
          throw new Error(`TTS failed (${res.status})`);
        }
        return await res.blob();
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") throw err;
        lastError = err instanceof Error ? err : new Error(String(err));
        if (attempt < MAX_RETRIES) {
          await new Promise((r) => setTimeout(r, RETRY_DELAY * (attempt + 1)));
        }
      }
    }
    throw lastError ?? new Error("TTS failed after retries");
  }

  const speak = useCallback(
    (text: string, voice?: string): Promise<void> => {
      return new Promise((resolve, reject) => {
        if (mode === "browser") {
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = language;
          utterance.onend = () => resolve();
          utterance.onerror = (e) => {
            if (e.error === "canceled") resolve();
            else reject(e);
          };
          speechSynthesis.speak(utterance);
        } else {
          const controller = new AbortController();
          abortRef.current = controller;
          const v = voice || "alloy";
          const cacheKey = `${v}:${text}`;

          const blobPromise = preloadCacheRef.current.has(cacheKey)
            ? Promise.resolve(preloadCacheRef.current.get(cacheKey)!)
            : fetchTTSWithRetry(text, v, controller.signal);

          blobPromise
            .then((blob) => {
              preloadCacheRef.current.delete(cacheKey);
              const url = URL.createObjectURL(blob);
              const audio = new Audio(url);
              audioRef.current = audio;
              audio.onended = () => {
                URL.revokeObjectURL(url);
                resolve();
              };
              audio.onerror = () => {
                URL.revokeObjectURL(url);
                reject(new Error("Audio playback failed"));
              };
              audio.play();
            })
            .catch((err) => {
              if (err.name === "AbortError") resolve();
              else reject(err);
            });
        }
      });
    },
    [mode, language]
  );

  const stop = useCallback(() => {
    if (mode === "browser") {
      speechSynthesis.cancel();
    } else {
      abortRef.current?.abort();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    }
  }, [mode]);

  /** Preload audio for a line so it's instant when needed */
  const preload = useCallback(
    (text: string, voice?: string) => {
      if (mode !== "ai") return;
      const v = voice || "alloy";
      const cacheKey = `${v}:${text}`;
      if (preloadCacheRef.current.has(cacheKey)) return;
      const controller = new AbortController();
      fetchTTSWithRetry(text, v, controller.signal)
        .then((blob) => {
          preloadCacheRef.current.set(cacheKey, blob);
        })
        .catch(() => {
          // Preload failure is non-critical
        });
    },
    [mode]
  );

  return { speak, stop, preload };
}
