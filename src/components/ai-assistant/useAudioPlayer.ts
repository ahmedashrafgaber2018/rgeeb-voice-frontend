"use client";

import * as React from "react";

export function useAudioPlayer() {
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [currentId, setCurrentId] = React.useState<string | null>(null);
  const [autoPlay, setAutoPlay] = React.useState(true);

  const play = React.useCallback((url: string, messageId: string) => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    const audio = new Audio(url);
    audioRef.current = audio;
    setCurrentId(messageId);
    audio.onplay = () => setIsPlaying(true);
    audio.onended = () => {
      setIsPlaying(false);
      setCurrentId(null);
    };
    audio.onerror = () => {
      setIsPlaying(false);
      setCurrentId(null);
    };
    audio.play().catch(() => setIsPlaying(false));
  }, []);

  const pause = React.useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }, []);

  const toggle = React.useCallback(
    (url: string, messageId: string) => {
      if (isPlaying && currentId === messageId) {
        pause();
      } else {
        play(url, messageId);
      }
    },
    [isPlaying, currentId, play, pause],
  );

  React.useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  return { play, pause, toggle, isPlaying, currentId, autoPlay, setAutoPlay };
}

export type AudioPlayer = ReturnType<typeof useAudioPlayer>;
