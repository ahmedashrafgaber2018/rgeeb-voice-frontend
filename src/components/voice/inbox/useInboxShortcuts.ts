"use client";

import * as React from "react";
import type { VoiceCallRow } from "@/types/voice";

export interface UseInboxShortcutsOptions {
  displayedList: VoiceCallRow[];
  focusedIndex: number;
  setFocusedIndex: React.Dispatch<React.SetStateAction<number>>;
  selectedCount: number;
  activeTab: "open" | "done";
  canManage: boolean;
  searchRef: React.RefObject<HTMLInputElement | null>;
  onToggleSelect: (id: string) => void;
  onBulkMark: (handled: boolean) => Promise<void> | void;
  onMarkOne: (call: VoiceCallRow, handled: boolean) => Promise<void> | void;
  onOpenCall: (id: string) => void;
  onClearSelection: () => void;
}

/**
 * Keyboard shortcuts for the Follow-up Inbox:
 * j/k or ArrowDown/ArrowUp move, x select, e mark handled, o/Enter quick view, / search, Esc clear.
 */
export function useInboxShortcuts({
  displayedList,
  focusedIndex,
  setFocusedIndex,
  selectedCount,
  activeTab,
  canManage,
  searchRef,
  onToggleSelect,
  onBulkMark,
  onMarkOne,
  onOpenCall,
  onClearSelection,
}: UseInboxShortcutsOptions) {
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable ||
        target?.closest?.("[role='dialog'],[role='listbox']")
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const current = focusedIndex >= 0 ? displayedList[focusedIndex] : undefined;

      switch (e.key) {
        case "j":
        case "ArrowDown":
          if (displayedList.length === 0) return;
          e.preventDefault();
          setFocusedIndex((i) => Math.min(displayedList.length - 1, i + 1));
          break;
        case "k":
        case "ArrowUp":
          if (displayedList.length === 0) return;
          e.preventDefault();
          setFocusedIndex((i) => Math.max(0, i - 1));
          break;
        case "x":
          if (current) {
            e.preventDefault();
            onToggleSelect(current.id);
          }
          break;
        case "e":
          if (!canManage) return;
          if (selectedCount > 0) {
            e.preventDefault();
            void onBulkMark(activeTab === "open");
          } else if (current) {
            e.preventDefault();
            void onMarkOne(current, !current.handled_at);
          }
          break;
        case "o":
        case "Enter":
          if (current) {
            e.preventDefault();
            onOpenCall(current.id);
          }
          break;
        case "/":
          e.preventDefault();
          searchRef.current?.focus();
          break;
        case "Escape":
          if (selectedCount > 0) onClearSelection();
          break;
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    focusedIndex,
    setFocusedIndex,
    displayedList,
    selectedCount,
    activeTab,
    canManage,
    searchRef,
    onBulkMark,
    onToggleSelect,
    onMarkOne,
    onOpenCall,
    onClearSelection,
  ]);
}
