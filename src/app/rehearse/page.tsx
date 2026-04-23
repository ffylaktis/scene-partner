"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { ParsedScript, TTSMode } from "@/types/script";
import { loadScript, loadSelectedCharacter } from "@/lib/script-store";
import { useRehearsal } from "@/lib/use-rehearsal";
import { useTTS } from "@/lib/use-tts";
import { useSpeechRecognition } from "@/lib/use-speech-recognition";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Pause,
  Play,
  SkipBack,
  SkipForward,
  RotateCcw,
  Volume2,
  Bot,
  Mic,
  MicOff,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

export default function RehearsePage() {
  const [script, setScript] = useState<ParsedScript | null>(null);
  const [myCharacter, setMyCharacter] = useState<string>("");
  const [ttsMode, setTtsMode] = useState<TTSMode>("browser");
  const [ready, setReady] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const loaded = loadScript();
    const char = loadSelectedCharacter();
    if (!loaded || !char) {
      router.push("/");
      return;
    }
    setScript(loaded);
    setMyCharacter(char);
    setReady(true);
  }, [router]);

  if (!ready || !script || !myCharacter) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Preparing rehearsal...</span>
        </div>
      </main>
    );
  }

  return (
    <RehearsalPlayer
      script={script}
      myCharacter={myCharacter}
      ttsMode={ttsMode}
      onTTSModeChange={setTtsMode}
      onExit={() => router.push("/review")}
    />
  );
}

function RehearsalPlayer({
  script,
  myCharacter,
  ttsMode,
  onTTSModeChange,
  onExit,
}: {
  script: ParsedScript;
  myCharacter: string;
  ttsMode: TTSMode;
  onTTSModeChange: (mode: TTSMode) => void;
  onExit: () => void;
}) {
  const language = script.language || "en-US";
  const rehearsal = useRehearsal(script, myCharacter);
  const { speak, stop, preload } = useTTS(ttsMode, language);
  const isSpeakingRef = useRef(false);
  const [micEnabled, setMicEnabled] = useState(true);
  const [silenceDelay, setSilenceDelay] = useState(2);

  // Per-beat delay: use beat-specific delay if set, otherwise global default
  const currentDelay = rehearsal.currentBeat?.silenceDelay ?? silenceDelay;

  const [browserWarningShown, setBrowserWarningShown] = useState(false);

  const mic = useSpeechRecognition({
    onSpeechEnd: () => {
      rehearsal.advance();
    },
    onPermissionDenied: () => {
      setMicEnabled(false);
      toast.error(
        "Microphone access was denied. You can use the Skip button to advance your lines manually.",
        { duration: 6000 }
      );
    },
    silenceTimeout: currentDelay * 1000,
    language,
  });

  // Warn once if speech recognition fell back to volume detection
  useEffect(() => {
    if (mic.mode === "volume" && !browserWarningShown) {
      setBrowserWarningShown(true);
      toast.warning(
        "Speech recognition isn't supported in this browser. Using volume detection instead — it can detect when you stop speaking but can't verify your lines.",
        { duration: 8000 }
      );
    }
  }, [mic.mode, browserWarningShown]);

  // Preload the next non-player line while user is reading/speaking
  useEffect(() => {
    if (ttsMode !== "ai") return;
    const nextIndex = rehearsal.currentBeatIndex + 1;
    for (let i = nextIndex; i < script.beats.length; i++) {
      const beat = script.beats[i];
      if (beat.character !== myCharacter) {
        preload(beat.line, script.characterVoices?.[beat.character] || "alloy");
        break;
      }
    }
  }, [rehearsal.currentBeatIndex, ttsMode, script, myCharacter, preload]);

  const playCurrentBeat = useCallback(async () => {
    const beat = rehearsal.currentBeat;
    if (!beat) return;

    if (beat.character === myCharacter) {
      rehearsal.setWaiting();
      if (micEnabled && mic.supported) {
        mic.start();
      }
    } else {
      mic.stop();
      rehearsal.setPlaying();
      if (!isSpeakingRef.current) {
        isSpeakingRef.current = true;
        const voice = script.characterVoices?.[beat.character] || "alloy";
        try {
          await speak(beat.line, voice);
        } catch {
          toast.error("Failed to play line. Skipping.");
        } finally {
          isSpeakingRef.current = false;
        }
        rehearsal.advance();
      }
    }
  }, [rehearsal.currentBeat, myCharacter, speak, rehearsal]);

  useEffect(() => {
    if (
      rehearsal.status !== "paused" &&
      rehearsal.status !== "finished" &&
      rehearsal.currentBeat &&
      !isSpeakingRef.current
    ) {
      playCurrentBeat();
    }
  }, [rehearsal.currentBeatIndex, rehearsal.status]);

  function handleNext() {
    stop();
    mic.stop();
    isSpeakingRef.current = false;
    rehearsal.advance();
  }

  function handlePause() {
    stop();
    mic.stop();
    isSpeakingRef.current = false;
    rehearsal.pause();
  }

  function handleResume() {
    rehearsal.resume();
    playCurrentBeat();
  }

  function handleRewind() {
    stop();
    mic.stop();
    isSpeakingRef.current = false;
    rehearsal.rewind();
  }

  function handleSkip() {
    stop();
    mic.stop();
    isSpeakingRef.current = false;
    rehearsal.skip();
  }

  function handleRestart() {
    stop();
    mic.stop();
    isSpeakingRef.current = false;
    rehearsal.restart();
  }

  function handleTTSToggle() {
    const next = ttsMode === "browser" ? "ai" : "browser";
    onTTSModeChange(next);
    toast.info(next === "ai" ? "Switched to AI Voice" : "Switched to Browser TTS");
  }

  const { currentBeat, isMyLine, status, progress } = rehearsal;

  return (
    <main className="flex flex-1 flex-col items-center justify-between p-4">
      {/* Header */}
      <div className="w-full max-w-2xl">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-lg font-semibold">{script.title}</h1>
          <div className="flex flex-wrap items-center gap-2">
            {mic.supported && (
              <>
                <button
                  onClick={() => {
                    if (mic.listening) mic.stop();
                    setMicEnabled(!micEnabled);
                  }}
                  className={`flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs transition-colors hover:bg-muted ${micEnabled ? "" : "opacity-50"}`}
                  aria-label={micEnabled ? "Disable microphone" : "Enable microphone"}
                  aria-pressed={micEnabled}
                >
                  {micEnabled ? <Mic className="h-3 w-3" aria-hidden="true" /> : <MicOff className="h-3 w-3" aria-hidden="true" />}
                  {micEnabled ? "Mic On" : "Mic Off"}
                </button>
                {micEnabled && (
                  <div className="flex items-center gap-1 rounded-full border border-border px-2 py-1 text-xs" role="group" aria-label="Silence delay">
                    <button
                      onClick={() => setSilenceDelay(Math.max(0.5, silenceDelay - 0.5))}
                      className="px-1 hover:text-foreground text-muted-foreground"
                      aria-label="Decrease silence delay"
                    >
                      -
                    </button>
                    <span className="w-8 text-center">{silenceDelay}s</span>
                    <button
                      onClick={() => setSilenceDelay(Math.min(10, silenceDelay + 0.5))}
                      className="px-1 hover:text-foreground text-muted-foreground"
                      aria-label="Increase silence delay"
                    >
                      +
                    </button>
                  </div>
                )}
              </>
            )}
            <button
              onClick={handleTTSToggle}
              className="flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs transition-colors hover:bg-muted"
              aria-label={`Switch to ${ttsMode === "browser" ? "AI" : "browser"} voice`}
            >
              {ttsMode === "browser" ? (
                <Volume2 className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Bot className="h-3 w-3" aria-hidden="true" />
              )}
              {ttsMode === "browser" ? "Browser TTS" : "AI Voice"}
            </button>
            <Button variant="ghost" size="sm" onClick={onExit}>
              Exit
            </Button>
          </div>
        </div>
        <Progress value={progress} className="h-1" />
        <p className="mt-1 text-xs text-muted-foreground">
          Line {rehearsal.currentBeatIndex + 1} of {script.beats.length}
        </p>
      </div>

      {/* Main display */}
      <div className="flex w-full max-w-2xl flex-1 items-center justify-center" role="status" aria-live="polite">
        {status === "finished" ? (
          <div className="text-center">
            <h2 className="text-2xl font-bold">Scene Complete</h2>
            <p className="mt-2 text-muted-foreground">Great work!</p>
            <div className="mt-6 flex gap-3">
              <Button onClick={handleRestart} variant="outline">
                <RotateCcw className="mr-2 h-4 w-4" />
                Run Again
              </Button>
              <Button onClick={onExit}>Back to Script</Button>
            </div>
          </div>
        ) : currentBeat ? (
          <Card className="w-full p-6 md:p-10">
            {currentBeat.stageDirection && (
              <p className="mb-4 text-center text-sm italic text-muted-foreground">
                ({currentBeat.stageDirection})
              </p>
            )}
            <Badge
              variant={isMyLine ? "default" : "secondary"}
              className="mb-3"
            >
              {currentBeat.character}
              {isMyLine && " (You)"}
            </Badge>
            {isMyLine ? (
              <div>
                <p className="text-xl font-medium leading-relaxed md:text-3xl">
                  Your line
                </p>
                <p className="mt-4 text-base text-muted-foreground md:text-lg">
                  {currentBeat.line}
                </p>
                {mic.listening && (
                  <div className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground" role="status" aria-live="assertive">
                    <Mic className="h-4 w-4 animate-pulse text-red-500" aria-hidden="true" />
                    Listening ({currentDelay}s delay)... speak your line
                  </div>
                )}
                <Button onClick={handleNext} size="lg" className="mt-4 w-full" variant={mic.listening ? "outline" : "default"}>
                  {mic.listening ? "Skip (manual)" : "Done — Next Line"}
                </Button>
              </div>
            ) : (
              <p className="text-xl font-medium leading-relaxed md:text-3xl">
                {currentBeat.line}
              </p>
            )}
          </Card>
        ) : null}
      </div>

      {/* Transport controls */}
      {status !== "finished" && (
        <div className="flex w-full max-w-2xl items-center justify-center gap-2 pb-4">
          <Button variant="ghost" size="icon" onClick={handleRewind} aria-label="Previous line">
            <SkipBack className="h-5 w-5" />
          </Button>
          {status === "paused" ? (
            <Button variant="outline" size="icon" onClick={handleResume} aria-label="Resume">
              <Play className="h-5 w-5" />
            </Button>
          ) : (
            <Button variant="outline" size="icon" onClick={handlePause} aria-label="Pause">
              <Pause className="h-5 w-5" />
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={handleSkip} aria-label="Next line">
            <SkipForward className="h-5 w-5" />
          </Button>
        </div>
      )}
    </main>
  );
}
