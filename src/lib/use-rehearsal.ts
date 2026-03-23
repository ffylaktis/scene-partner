"use client";

import { useReducer, useCallback } from "react";
import { ParsedScript, RehearsalStatus } from "@/types/script";

interface RehearsalState {
  currentBeatIndex: number;
  status: RehearsalStatus;
}

type Action =
  | { type: "PLAY" }
  | { type: "WAIT_FOR_ACTOR" }
  | { type: "NEXT" }
  | { type: "PAUSE" }
  | { type: "RESUME" }
  | { type: "REWIND" }
  | { type: "SKIP" }
  | { type: "FINISH" }
  | { type: "RESTART" };

function reducer(
  state: RehearsalState,
  action: Action
): RehearsalState {
  switch (action.type) {
    case "PLAY":
      return { ...state, status: "playing" };
    case "WAIT_FOR_ACTOR":
      return { ...state, status: "waiting-for-actor" };
    case "NEXT":
      return { ...state, currentBeatIndex: state.currentBeatIndex + 1 };
    case "PAUSE":
      return { ...state, status: "paused" };
    case "RESUME":
      return state;
    case "REWIND":
      return {
        ...state,
        currentBeatIndex: Math.max(0, state.currentBeatIndex - 1),
      };
    case "SKIP":
      return { ...state, currentBeatIndex: state.currentBeatIndex + 1 };
    case "FINISH":
      return { ...state, status: "finished" };
    case "RESTART":
      return { currentBeatIndex: 0, status: "playing" };
    default:
      return state;
  }
}

export function useRehearsal(script: ParsedScript, myCharacter: string) {
  const [state, dispatch] = useReducer(reducer, {
    currentBeatIndex: 0,
    status: "playing",
  });

  const currentBeat =
    state.currentBeatIndex < script.beats.length
      ? script.beats[state.currentBeatIndex]
      : null;

  const isMyLine = currentBeat?.character === myCharacter;
  const progress =
    script.beats.length > 0
      ? (state.currentBeatIndex / script.beats.length) * 100
      : 0;

  const advance = useCallback(() => {
    if (state.currentBeatIndex + 1 >= script.beats.length) {
      dispatch({ type: "FINISH" });
    } else {
      dispatch({ type: "NEXT" });
    }
  }, [state.currentBeatIndex, script.beats.length]);

  const pause = useCallback(() => dispatch({ type: "PAUSE" }), []);
  const resume = useCallback(() => dispatch({ type: "RESUME" }), []);
  const rewind = useCallback(() => dispatch({ type: "REWIND" }), []);
  const skip = useCallback(() => {
    if (state.currentBeatIndex + 1 >= script.beats.length) {
      dispatch({ type: "FINISH" });
    } else {
      dispatch({ type: "SKIP" });
    }
  }, [state.currentBeatIndex, script.beats.length]);
  const restart = useCallback(() => dispatch({ type: "RESTART" }), []);
  const setPlaying = useCallback(() => dispatch({ type: "PLAY" }), []);
  const setWaiting = useCallback(
    () => dispatch({ type: "WAIT_FOR_ACTOR" }),
    []
  );

  return {
    ...state,
    currentBeat,
    isMyLine,
    progress,
    advance,
    pause,
    resume,
    rewind,
    skip,
    restart,
    setPlaying,
    setWaiting,
  };
}
