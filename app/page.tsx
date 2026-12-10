"use client";

import React, { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import {
  BookOpen,
  Coffee,
  Compass,
  HelpCircle,
  Keyboard,
  MousePointerClick,
  Move,
  X,
} from "lucide-react";
import PopUpTownCanvas, {
  type HoveredLandmarkInfo,
} from "@/components/PopUpTownCanvas";
import PopUpChatPanel from "@/components/PopUpChatPanel";
import StoryOrderModal from "@/components/StoryOrderModal";
import {
  ACTS,
  ALL_ENCOUNTERS,
  getActById,
  getEncounterById,
  type SceneId,
} from "@/lib/storyData";
import { cn } from "@/lib/utils";

const VISITED_STORAGE_KEY = "skotoprigonyevsk-popup-visited-v1";
const EMPTY_VISITED: string[] = [];

const visitedListeners = new Set<() => void>();
let cachedVisitedRaw: string | null = null;
let cachedVisitedList: string[] = EMPTY_VISITED;

function subscribeVisited(callback: () => void) {
  visitedListeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === VISITED_STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    visitedListeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getVisitedSnapshot(): string[] {
  if (typeof window === "undefined") return EMPTY_VISITED;
  try {
    const raw = window.localStorage.getItem(VISITED_STORAGE_KEY);
    if (raw === cachedVisitedRaw) return cachedVisitedList;
    cachedVisitedRaw = raw;
    if (!raw) {
      cachedVisitedList = EMPTY_VISITED;
      return cachedVisitedList;
    }
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      cachedVisitedList = parsed.filter((v): v is string => typeof v === "string");
      return cachedVisitedList;
    }
  } catch {
    // Ignore storage read errors in restricted browsing modes
  }
  cachedVisitedList = EMPTY_VISITED;
  return cachedVisitedList;
}

function getVisitedServerSnapshot(): string[] {
  return EMPTY_VISITED;
}

function recordVisitedEncounter(encounterId: string) {
  if (typeof window === "undefined") return;
  const current = getVisitedSnapshot();
  if (current.includes(encounterId)) return;
  const next = [...current, encounterId];
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(VISITED_STORAGE_KEY, serialized);
    cachedVisitedRaw = serialized;
    cachedVisitedList = next;
  } catch {
    cachedVisitedList = next;
  }
  for (const listener of visitedListeners) {
    listener();
  }
}

export default function Home() {
  const [activeScene, setActiveScene] = useState<SceneId>("scene1");
  const [selectedEncounterId, setSelectedEncounterId] = useState<string | null>(
    null
  );
  const [hoveredLandmark, setHoveredLandmark] =
    useState<HoveredLandmarkInfo | null>(null);
  const [storyOrderOpen, setStoryOrderOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);

  const visitedIds = useSyncExternalStore(
    subscribeVisited,
    getVisitedSnapshot,
    getVisitedServerSnapshot
  );

  const activeAct = getActById(activeScene);
  const selectedEncounter = getEncounterById(selectedEncounterId);
  const visitedSet = new Set(visitedIds);

  const handleSelectScene = useCallback((scene: SceneId) => {
    setSelectedEncounterId(null);
    setHoveredLandmark(null);
    setActiveScene(scene);
  }, []);

  const handleSelectEncounter = useCallback((encounterId: string) => {
    const enc = getEncounterById(encounterId);
    if (!enc) return;
    setActiveScene(enc.scene);
    setSelectedEncounterId(enc.id);
    setHoveredLandmark(null);
    setControlsOpen(false);
    recordVisitedEncounter(enc.id);
  }, []);

  const handleJumpToEncounter = useCallback(
    (scene: SceneId, encounterId: string) => {
      setActiveScene(scene);
      setSelectedEncounterId(encounterId);
      setHoveredLandmark(null);
      recordVisitedEncounter(encounterId);
    },
    []
  );

  const handleCloseStage = useCallback(() => {
    setSelectedEncounterId(null);
  }, []);

  const handleConversationActivity = useCallback((encounterId: string) => {
    recordVisitedEncounter(encounterId);
  }, []);

  // Esc key closes open overlays or pulls back from the cutaway stage
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (storyOrderOpen) {
        setStoryOrderOpen(false);
      } else if (controlsOpen) {
        setControlsOpen(false);
      } else if (selectedEncounterId) {
        setSelectedEncounterId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [storyOrderOpen, controlsOpen, selectedEncounterId]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0e0806]">
      {/* Live 3D Unfolding Pop-Up Book Stage */}
      <PopUpTownCanvas
        activeScene={activeScene}
        selectedEncounterId={selectedEncounterId}
        visitedIds={visitedIds}
        onSelectEncounter={handleSelectEncounter}
        onHoverEncounter={setHoveredLandmark}
      />

      {/* Soft Theatrical Vignette */}
      <div className="theatre-vignette fixed inset-0 z-10" />

      {/* Projected Hover Plaque over 3D Landmarks */}
      {hoveredLandmark && !selectedEncounter && (
        <div
          className="pointer-events-none fixed z-20 -translate-x-1/2 -translate-y-full transition-opacity duration-150"
          style={{
            left: `${Math.min(Math.max(hoveredLandmark.x, 140), typeof window !== "undefined" ? window.innerWidth - 140 : hoveredLandmark.x)}px`,
            top: `${Math.max(hoveredLandmark.y - 16, 86)}px`,
          }}
        >
          <div className="rounded-lg border border-[#d4af68]/50 bg-[#140c08]/92 px-3.5 py-2 shadow-[0_12px_32px_rgba(0,0,0,0.75)] backdrop-blur-md">
            <p className="font-display text-base font-semibold leading-tight text-[#fbf6eb]">
              {hoveredLandmark.encounter.displayName}
            </p>
            <p className="font-serif text-xs text-[#d4af68]">
              {hoveredLandmark.encounter.landmark} ·{" "}
              {hoveredLandmark.encounter.sublocation}
            </p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-[#b8a484]">
              Click to open cutaway stage
            </p>
          </div>
        </div>
      )}

      {/* Top-Left Diegetic Title & Active Act Epigraph */}
      <header className="pointer-events-none fixed top-5 left-5 sm:top-6 sm:left-7 z-20 max-w-[65vw] sm:max-w-md">
        <div className="pointer-events-auto inline-block">
          <div className="flex items-center gap-2.5">
            <span className="h-[1px] w-6 bg-gradient-to-r from-transparent to-[#d4af68]/80" />
            <span className="text-[10px] uppercase tracking-[0.28em] text-[#d4af68]/90 font-sans">
              F. M. Dostoevsky
            </span>
          </div>
          <h1 className="mt-0.5 font-display text-2xl sm:text-[32px] font-semibold tracking-[0.16em] text-[#f3dfba] drop-shadow-[0_2px_14px_rgba(0,0,0,0.85)]">
            SKOTOPRIGONYEVSK
          </h1>
          <p className="font-serif italic text-xs sm:text-sm text-[#cbb99b]/90 drop-shadow-[0_1px_8px_rgba(0,0,0,0.85)]">
            An Interactive Pop-Up Theatre of The Brothers Karamazov
          </p>
        </div>

        {/* Quiet Act Citation Plaque */}
        <div className="mt-3 hidden md:block">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#d4af68]/80">
            Act {activeAct.roman} · {activeAct.bookCitation}
          </p>
          <p className="mt-0.5 max-w-sm font-serif italic text-[13px] text-[#cbb99b]/75">
            {activeAct.epigraph}
          </p>
        </div>
      </header>

      {/* Top-Right Quiet Translucent Utility Pills */}
      <nav
        aria-label="Theatre utilities"
        className={cn(
          "fixed top-5 right-5 sm:top-6 sm:right-7 z-20 flex items-center gap-2 transition-all duration-300",
          selectedEncounter && "sm:right-[465px] lg:right-[510px]"
        )}
      >
        <button
          type="button"
          onClick={() => {
            setStoryOrderOpen(true);
            setControlsOpen(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af68]/30 bg-[#140c08]/78 px-3.5 py-1.5 text-xs text-[#efe0c4] backdrop-blur-md hover:border-[#d4af68]/65 hover:bg-[#22150e]/90 transition-colors"
        >
          <Compass className="h-3.5 w-3.5 text-[#d4af68]" />
          <span>Story Order</span>
          <span className="ml-0.5 rounded-full bg-[#d4af68]/18 px-1.5 py-0.2 text-[10px] font-serif text-[#ebd094]">
            {visitedIds.length}/{ALL_ENCOUNTERS.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setControlsOpen((prev) => !prev)}
          aria-expanded={controlsOpen}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs backdrop-blur-md transition-colors",
            controlsOpen
              ? "border-[#d4af68]/70 bg-[#26170f]/92 text-[#fbf6eb]"
              : "border-[#d4af68]/30 bg-[#140c08]/78 text-[#efe0c4] hover:border-[#d4af68]/65 hover:bg-[#22150e]/90"
          )}
        >
          <HelpCircle className="h-3.5 w-3.5 text-[#d4af68]" />
          <span className="hidden sm:inline">Controls</span>
        </button>

        <a
          href="https://www.buymeacoffee.com/jasonshang"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af68]/30 bg-[#140c08]/78 px-3 py-1.5 text-xs text-[#efe0c4] backdrop-blur-md hover:border-[#d4af68]/65 hover:bg-[#22150e]/90 transition-colors"
        >
          <Coffee className="h-3.5 w-3.5 text-[#d4af68]" />
          <span className="hidden sm:inline">Support</span>
        </a>
      </nav>

      {/* Controls Popover */}
      {controlsOpen && (
        <div
          className={cn(
            "fixed top-16 right-5 sm:top-[68px] sm:right-7 z-30 w-72 rounded-xl border border-[#d4af68]/35 bg-[#150d09]/95 p-4 text-xs text-[#e3d3b6] shadow-[0_18px_48px_rgba(0,0,0,0.75)] backdrop-blur-md",
            selectedEncounter && "sm:right-[465px] lg:right-[510px]"
          )}
        >
          <div className="mb-2.5 flex items-center justify-between">
            <span className="font-display text-base font-semibold text-[#ebd094]">
              Stage Controls
            </span>
            <button
              type="button"
              onClick={() => setControlsOpen(false)}
              className="rounded p-0.5 text-[#b8a484] hover:text-[#fbf6eb]"
              aria-label="Close controls"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <ul className="space-y-2 font-serif text-[13.5px] leading-snug">
            <li className="flex items-start gap-2">
              <Move className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#d4af68]" />
              <span>Drag across the open book to orbit and inspect the paper-cut architecture.</span>
            </li>
            <li className="flex items-start gap-2">
              <Keyboard className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#d4af68]" />
              <span>
                Scroll or press <kbd className="rounded bg-[#2b1b12] px-1 text-[11px] text-[#ebd094]">W</kbd>/
                <kbd className="rounded bg-[#2b1b12] px-1 text-[11px] text-[#ebd094]">S</kbd> to glide down the lane;{" "}
                <kbd className="rounded bg-[#2b1b12] px-1 text-[11px] text-[#ebd094]">A</kbd>/
                <kbd className="rounded bg-[#2b1b12] px-1 text-[11px] text-[#ebd094]">D</kbd> to pan pages.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <MousePointerClick className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#d4af68]" />
              <span>Click any 3D building or character pill below to swing open its hinged stage doors.</span>
            </li>
            <li className="flex items-start gap-2">
              <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#d4af68]" />
              <span>Use the 4-Act Page-Turn Bar to fold the diorama and turn to the next chapter.</span>
            </li>
          </ul>
        </div>
      )}

      {/* Bottom-Center 4-Act Page-Turn Bar & Active Act Landmark Pills */}
      <div
        className={cn(
          "fixed bottom-4 left-1/2 z-20 w-[calc(100%-1.5rem)] max-w-[740px] -translate-x-1/2 transition-all duration-300",
          selectedEncounter &&
            "hidden sm:block sm:max-w-[calc(100vw-480px)] sm:left-[calc((100vw-445px)/2)] lg:max-w-[680px] lg:left-[calc((100vw-490px)/2)]"
        )}
      >
        {/* Quick Landmark / Character Pills for the Active Act */}
        <div className="mb-2 flex flex-wrap items-center justify-center gap-1.5">
          {activeAct.encounters.map((enc) => {
            const isSelected = selectedEncounterId === enc.id;
            const isVisited = visitedSet.has(enc.id);
            return (
              <button
                key={enc.id}
                type="button"
                onClick={() => handleSelectEncounter(enc.id)}
                className={cn(
                  "group inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-left backdrop-blur-md transition-all duration-200",
                  isSelected
                    ? "border-[#e6c173] bg-[#2c1a11]/95 text-[#fbf6eb] shadow-[0_0_20px_rgba(212,175,104,0.35)]"
                    : "border-[#d4af68]/28 bg-[#140c08]/82 text-[#e8d7ba] hover:border-[#d4af68]/65 hover:bg-[#22150e]/92"
                )}
              >
                <span className="relative h-6 w-6 shrink-0 overflow-hidden rounded-full border border-[#d4af68]/55">
                  <Image
                    src={enc.avatarUrl}
                    alt={enc.displayName}
                    fill
                    sizes="24px"
                    className="object-cover sepia-[0.2]"
                  />
                </span>
                <span className="flex flex-col leading-none pr-0.5">
                  <span className="font-serif text-[13px] font-medium">
                    {enc.shortLabel}
                  </span>
                  <span className="text-[9.5px] text-[#baa584] hidden md:inline">
                    {enc.sublocation}
                  </span>
                </span>
                {isVisited && (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#d4af68]"
                    title="Visited"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Sleek Dark Frosted-Glass 4-Act Page-Turn Bar */}
        <div
          role="tablist"
          aria-label="Acts of The Brothers Karamazov"
          className="grid grid-cols-2 sm:grid-cols-4 gap-1 rounded-2xl border border-[#d4af68]/30 bg-[#120b08]/85 p-1.5 shadow-[0_14px_45px_rgba(0,0,0,0.72)] backdrop-blur-md"
        >
          {ACTS.map((act) => {
            const isActive = act.id === activeScene;
            return (
              <button
                key={act.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectScene(act.id)}
                className={cn(
                  "flex flex-col items-center justify-center rounded-xl px-2.5 py-2 text-center transition-all duration-200",
                  isActive
                    ? "bg-gradient-to-b from-[#332015] to-[#23150e] text-[#fbf6eb] border border-[#d4af68]/55 shadow-inner"
                    : "border border-transparent text-[#c2b093] hover:bg-[#20140e]/70 hover:text-[#f2e5cb]"
                )}
              >
                <span className="font-display text-sm sm:text-[15px] font-semibold tracking-wide">
                  <span className="text-[#d4af68] mr-1">{act.roman}.</span>
                  {act.shortTitle}
                </span>
                <span className="mt-0.5 hidden sm:block text-[10px] font-serif italic text-[#b4a081] truncate max-w-full">
                  {act.timePeriod}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Literary Salon Conversation Panel (beside the glowing open 3D cutaway stage) */}
      {selectedEncounter && (
        <PopUpChatPanel
          key={selectedEncounter.id}
          act={activeAct}
          encounter={selectedEncounter}
          onClose={handleCloseStage}
          onSelectEncounter={handleSelectEncounter}
          onConversationActivity={handleConversationActivity}
        />
      )}

      {/* Chronological Story Order Modal */}
      <StoryOrderModal
        open={storyOrderOpen}
        activeScene={activeScene}
        selectedEncounterId={selectedEncounterId}
        visitedIds={visitedIds}
        onClose={() => setStoryOrderOpen(false)}
        onJumpToEncounter={handleJumpToEncounter}
      />
    </main>
  );
}
