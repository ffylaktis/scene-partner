"use client";

import { useCallback, useRef } from "react";
import { TTSMode } from "@/types/script";

export function useTTS(mode: TTSMode) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const speak = useCallback(
    (text: string): Promise<void> => {
      return new Promise((resolve, reject) => {
        if (mode === "browser") {
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.onend = () => resolve();
          utterance.onerror = (e) => {
            if (e.error === "canceled") resolve();
            else reject(e);
          };
          speechSynthesis.speak(utterance);
        } else {
          const controller = new AbortController();
          abortRef.current = controller;

          fetch("/api/tts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text }),
            signal: controller.signal,
          })
            .then((res) => res.blob())
            .then((blob) => {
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
    [mode]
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

  return { speak, stop };
}
