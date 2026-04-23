"use client";

import { useCallback, useRef, useState } from "react";

interface UseSpeechRecognitionOptions {
  onSpeechEnd: () => void;
  onPermissionDenied?: () => void;
  silenceTimeout?: number;
  language?: string;
}

export type DetectionMode = "speech" | "volume" | null;

// Hybrid speech detection:
// 1. Try Web Speech API (real transcription, needs HTTPS)
// 2. Fall back to Web Audio API volume detection (works everywhere)
export function useSpeechRecognition({
  onSpeechEnd,
  onPermissionDenied,
  silenceTimeout = 2000,
  language = "en-US",
}: UseSpeechRecognitionOptions) {
  const [listening, setListening] = useState(false);
  const [mode, setMode] = useState<DetectionMode>(null);

  // Keep latest values in refs so callbacks always use current values
  const silenceTimeoutRef = useRef(silenceTimeout);
  silenceTimeoutRef.current = silenceTimeout;
  const onSpeechEndRef = useRef(onSpeechEnd);
  onSpeechEndRef.current = onSpeechEnd;
  const onPermissionDeniedRef = useRef(onPermissionDenied);
  onPermissionDeniedRef.current = onPermissionDenied;

  // Shared refs
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stoppedRef = useRef(false);

  // Web Speech API refs
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  const hasHeardFinalRef = useRef(false);

  // Web Audio API refs
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const hasHeardVolumeRef = useRef(false);

  const SPEECH_THRESHOLD = 0.02;

  const clearTimer = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const cleanupAudio = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    hasHeardVolumeRef.current = false;
  }, []);

  const cleanupSpeech = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.abort();
      recognitionRef.current = null;
    }
    hasHeardFinalRef.current = false;
  }, []);

  const stop = useCallback(() => {
    stoppedRef.current = true;
    clearTimer();
    cleanupSpeech();
    cleanupAudio();
    setListening(false);
    setMode(null);
  }, [clearTimer, cleanupSpeech, cleanupAudio]);

  // --- Volume detection fallback ---
  const startVolumeDetection = useCallback(async () => {
    if (stoppedRef.current) return;

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      onPermissionDeniedRef.current?.();
      return;
    }

    if (stoppedRef.current) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }

    streamRef.current = stream;
    const audioContext = new AudioContext();
    audioContextRef.current = audioContext;

    const source = audioContext.createMediaStreamSource(stream);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);

    const dataArray = new Float32Array(analyser.fftSize);
    setMode("volume");
    setListening(true);

    function checkVolume() {
      if (stoppedRef.current) return;

      analyser.getFloatTimeDomainData(dataArray);

      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i] * dataArray[i];
      }
      const rms = Math.sqrt(sum / dataArray.length);

      if (rms > SPEECH_THRESHOLD) {
        hasHeardVolumeRef.current = true;
        clearTimer();
      } else if (hasHeardVolumeRef.current && !silenceTimerRef.current) {
        silenceTimerRef.current = setTimeout(() => {
          stop();
          onSpeechEndRef.current();
        }, silenceTimeoutRef.current);
      }

      animFrameRef.current = requestAnimationFrame(checkVolume);
    }

    checkVolume();
  }, [onSpeechEnd, silenceTimeout, clearTimer, stop]);

  // --- Main start: try Speech API first, fall back to volume ---
  const start = useCallback(async () => {
    stop();
    stoppedRef.current = false;

    const SpeechRecognition =
      typeof window !== "undefined"
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : null;

    if (!SpeechRecognition) {
      // No Speech API available, go straight to volume
      await startVolumeDetection();
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = language;
    recognitionRef.current = recognition;

    let started = false;

    recognition.onstart = () => {
      if (stoppedRef.current) return;
      started = true;
      setMode("speech");
      setListening(true);
    };

    recognition.onresult = (e: any) => {
      if (stoppedRef.current) return;

      // Check if any result is final (sentence boundary)
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) {
          hasHeardFinalRef.current = true;
          // Start silence timer — user finished a sentence
          clearTimer();
          silenceTimerRef.current = setTimeout(() => {
            stop();
            onSpeechEnd();
          }, silenceTimeout);
        } else {
          // Interim result — user is still speaking, reset timer
          clearTimer();
        }
      }
    };

    recognition.onerror = (e: any) => {
      if (stoppedRef.current) return;

      const fatal =
        e.error === "network" ||
        e.error === "service-not-allowed" ||
        e.error === "not-allowed";

      if (e.error === "not-allowed") {
        cleanupSpeech();
        onPermissionDeniedRef.current?.();
        return;
      }

      if (fatal) {
        // Speech API won't work — fall back to volume detection
        cleanupSpeech();
        if (!stoppedRef.current) {
          startVolumeDetection();
        }
        return;
      }
      // non-fatal errors (no-speech, aborted) — ignore
    };

    recognition.onend = () => {
      if (stoppedRef.current) return;
      // If it ends unexpectedly without error and we haven't heard speech,
      // fall back to volume detection
      if (!hasHeardFinalRef.current && started) {
        cleanupSpeech();
        if (!stoppedRef.current) {
          startVolumeDetection();
        }
      }
    };

    try {
      recognition.start();
    } catch {
      // start() threw — fall back
      await startVolumeDetection();
    }
  }, [
    onSpeechEnd,
    silenceTimeout,
    clearTimer,
    cleanupSpeech,
    startVolumeDetection,
    stop,
  ]);

  const supported =
    typeof window !== "undefined" &&
    (!!window.SpeechRecognition ||
      !!window.webkitSpeechRecognition ||
      !!navigator.mediaDevices?.getUserMedia);

  return { start, stop, listening, supported, mode };
}
