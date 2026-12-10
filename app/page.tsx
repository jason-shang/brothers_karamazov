"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  Coffee,
  Compass,
  Navigation,
  Sparkles,
  X,
} from "lucide-react";
import LivingProseCanvas from "@/components/LivingProseCanvas";
import LivingProseChat from "@/components/LivingProseChat";
import {
  ACTS,
  ACT_MAP,
  getAllEncounters,
  type ActId,
  type CharacterNode,
  type PassageExcerpt,
} from "@/lib/storyData";

const CHRONICLE_STORAGE_KEY = "skotoprigonyevsk-living-prose-chronicle-v1";

export default function Home() {
  const [activeAct, setActiveAct] = useState<ActId>("scene1");
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterNode | null>(
    null
  );
  const [activePassages, setActivePassages] = useState<PassageExcerpt[]>([]);
  const [passageRevision, setPassageRevision] = useState(0);
  const [visitedKeys, setVisitedKeys] = useState<string[]>([]);
  const [showChronicle, setShowChronicle] = useState(false);
  const [showControlsHint, setShowControlsHint] = useState(false);
  const [nearbyLandmark, setNearbyLandmark] = useState("The Monastery & Main Street");

  const currentAct = ACT_MAP[activeAct];
  const allEncounters = useMemo(() => getAllEncounters(), []);

  // Load persisted Chronicle progress on mount
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CHRONICLE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as unknown;
        if (Array.isArray(parsed)) {
          const valid = parsed.filter((v): v is string => typeof v === "string");
          // Defer slightly to avoid cascading synchronous renders
          queueMicrotask(() => setVisitedKeys(valid));
        }
      }
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, []);

  // Fetch ambient establishing prose ribbons when switching Acts without a character open
  useEffect(() => {
    let cancelled = false;
    const leadChar = currentAct.characters[0];
    if (!leadChar || selectedCharacter) return;

    const loadAmbient = async () => {
      try {
        const res = await fetch("/api/passages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            scene: currentAct.id,
            character: leadChar.id,
            query: `${currentAct.title} ${currentAct.synopsis}`,
            limit: 3,
          }),
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { passages?: PassageExcerpt[] };
        if (!cancelled && data.passages && data.passages.length > 0) {
          setActivePassages(data.passages);
          setPassageRevision((r) => r + 1);
        }
      } catch {
        // Non-blocking ambient fetch
      }
    };

    void loadAmbient();
    return () => {
      cancelled = true;
    };
  }, [currentAct, selectedCharacter]);

  // Escape closes open overlays gracefully
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (selectedCharacter) {
          setSelectedCharacter(null);
        } else if (showChronicle) {
          setShowChronicle(false);
        } else if (showControlsHint) {
          setShowControlsHint(false);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedCharacter, showChronicle, showControlsHint]);

  const markVisited = useCallback((actId: ActId, characterId: string) => {
    const key = `${actId}:${characterId}`;
    setVisitedKeys((prev) => {
      if (prev.includes(key)) return prev;
      const next = [...prev, key];
      try {
        window.localStorage.setItem(CHRONICLE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const handleSelectAct = useCallback((actId: ActId) => {
    setActiveAct(actId);
    setSelectedCharacter(null);
    setShowChronicle(false);
  }, []);

  const handleSelectCharacter = useCallback(
    (character: CharacterNode) => {
      setActiveAct(character.actId);
      setSelectedCharacter(character);
      setShowChronicle(false);
      markVisited(character.actId, character.id);
    },
    [markVisited]
  );

  const handlePassagesUpdated = useCallback((passages: PassageExcerpt[]) => {
    setActivePassages(passages);
    setPassageRevision((r) => r + 1);
  }, []);

  const visitedSet = useMemo(() => new Set(visitedKeys), [visitedKeys]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0a0c16] text-[#f3ead8]">
      {/* Full-viewport 3D Living Typography Skotoprigonyevsk */}
      <LivingProseCanvas
        activeAct={activeAct}
        selectedCharacter={selectedCharacter}
        activePassages={activePassages}
        passageRevision={passageRevision}
        isChatOpen={Boolean(selectedCharacter)}
        onSelectCharacter={handleSelectCharacter}
        onNearbyLandmarkChange={setNearbyLandmark}
      />

      {/* Minimalist Top Bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-4 px-4 py-3.5 sm:px-6">
        {/* Top-Left Brand Mark */}
        <div className="pointer-events-auto flex flex-col">
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_12px_rgba(252,211,77,0.95)]" />
            <h1 className="font-display text-lg font-semibold tracking-[0.22em] text-[#faf0dc] sm:text-xl">
              SKOTOPRIGONYEVSK{" "}
              <span className="font-normal italic tracking-normal text-amber-300/85">
                · Living Text
              </span>
            </h1>
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] tracking-[0.12em] text-amber-100/65">
            <span className="uppercase">
              Act {currentAct.roman} · {currentAct.timeAndPlace}
            </span>
            <span className="hidden text-amber-200/35 sm:inline">|</span>
            <span className="hidden font-serif italic text-xs text-amber-200/75 sm:inline">
              {nearbyLandmark}
            </span>
          </div>
        </div>

        {/* Top-Right Controls */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setShowControlsHint((prev) => !prev);
              setShowChronicle(false);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] backdrop-blur-md transition-all ${
              showControlsHint
                ? "border-amber-300/60 bg-amber-300/20 text-amber-100"
                : "border-amber-200/20 bg-[#0b0e1c]/75 text-amber-100/80 hover:border-amber-300/45 hover:text-amber-50"
            }`}
          >
            <Navigation className="h-3.5 w-3.5 text-amber-300/85" />
            <span className="hidden sm:inline">WASD / Click to Walk</span>
            <span className="sm:hidden">Walk</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowChronicle((prev) => !prev);
              setShowControlsHint(false);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] backdrop-blur-md transition-all ${
              showChronicle
                ? "border-amber-300/60 bg-amber-300/20 text-amber-100"
                : "border-amber-200/20 bg-[#0b0e1c]/75 text-amber-100/80 hover:border-amber-300/45 hover:text-amber-50"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 text-amber-300/85" />
            <span>Chronicle</span>
            <span className="rounded-full bg-amber-300/18 px-1.5 py-0.2 text-[10px] text-amber-200">
              {visitedKeys.length}/{allEncounters.length}
            </span>
          </button>

          <a
            href="https://www.buymeacoffee.com/jasonshang"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/20 bg-[#0b0e1c]/75 px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-amber-200/80 backdrop-blur-md transition-all hover:border-amber-300/50 hover:bg-amber-300/15 hover:text-amber-100"
          >
            <Coffee className="h-3.5 w-3.5 text-amber-300/85" />
            <span className="hidden md:inline">Support</span>
          </a>
        </div>
      </header>

      {/* Navigation Controls Popover */}
      {showControlsHint && (
        <div className="fixed right-4 top-16 z-40 w-80 rounded-2xl border border-amber-300/30 bg-[#0b0e1b]/92 p-4 shadow-2xl backdrop-blur-xl sm:right-6">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-amber-200">
              <Compass className="h-4 w-4 text-amber-300" />
              Navigating the Living Text
            </span>
            <button
              type="button"
              onClick={() => setShowControlsHint(false)}
              className="rounded p-1 text-amber-100/60 hover:text-amber-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <ul className="space-y-2 text-xs leading-relaxed text-amber-100/80">
            <li className="flex justify-between gap-3">
              <span className="font-mono text-amber-300">W A S D / Arrows</span>
              <span className="text-right">Walk down Skotoprigonyevsk</span>
            </li>
            <li className="flex justify-between gap-3">
              <span className="font-mono text-amber-300">Drag Canvas</span>
              <span className="text-right">Look around in 360°</span>
            </li>
            <li className="flex justify-between gap-3">
              <span className="font-mono text-amber-300">Click Street</span>
              <span className="text-right">Glide smoothly to that spot</span>
            </li>
            <li className="flex justify-between gap-3">
              <span className="font-mono text-amber-300">Click Pedestal</span>
              <span className="text-right">Approach &amp; summon prose ribbons</span>
            </li>
          </ul>
          <p className="mt-3 border-t border-amber-200/15 pt-2.5 font-serif text-[13px] italic text-amber-200/75">
            Every conversation pulls live passages from Dostoevsky&apos;s novel and lifts
            them as golden 3D calligraphic ribbons off the surrounding facades.
          </p>
        </div>
      )}

      {/* Chronicle Progress Tracker Drawer */}
      {showChronicle && (
        <div className="prose-scroll fixed right-4 top-16 z-40 max-h-[72vh] w-[calc(100vw-2rem)] max-w-md overflow-y-auto rounded-2xl border border-amber-300/30 bg-[#0b0e1b]/94 p-5 shadow-2xl backdrop-blur-xl sm:right-6">
          <div className="mb-3 flex items-center justify-between border-b border-amber-200/15 pb-3">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#faf0dc]">
                Chronicle of Skotoprigonyevsk
              </h2>
              <p className="text-xs text-amber-200/65">
                {visitedKeys.length} of {allEncounters.length} canon encounters witnessed
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowChronicle(false)}
              className="rounded-lg p-1.5 text-amber-100/60 hover:bg-amber-300/10 hover:text-amber-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-4">
            {ACTS.map((act) => (
              <div key={act.id} className="space-y-1.5">
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-base font-semibold text-amber-200">
                    Act {act.roman} · {act.title}
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.14em] text-amber-100/45">
                    {act.timeAndPlace}
                  </span>
                </div>

                <div className="space-y-1">
                  {act.characters.map((char) => {
                    const key = `${act.id}:${char.id}`;
                    const visited = visitedSet.has(key);
                    const isCurrent =
                      activeAct === act.id && selectedCharacter?.id === char.id;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleSelectCharacter(char)}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                          isCurrent
                            ? "border-amber-300/55 bg-amber-300/18"
                            : "border-amber-200/12 bg-[#111526]/70 hover:border-amber-300/35 hover:bg-amber-300/10"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate font-serif text-[15px] text-[#f5ebd6]">
                            {char.displayName}{" "}
                            <span className="text-xs italic text-amber-300/70">
                              · {char.roleBadge}
                            </span>
                          </p>
                          <p className="truncate text-[11px] text-amber-100/55">
                            {char.landmark}
                          </p>
                        </div>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            visited
                              ? "border-amber-300/70 bg-amber-300/25 text-amber-200"
                              : "border-amber-200/25 text-transparent"
                          }`}
                        >
                          <Check className="h-3 w-3" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Left-Side Live Prose Ribbon Ticker (Visible while walking or conversing!) */}
      {activePassages.length > 0 && (
        <div className="pointer-events-none fixed bottom-28 left-4 z-20 hidden max-w-sm rounded-xl border border-amber-300/20 bg-[#0b0e1b]/72 px-4 py-2.5 backdrop-blur-md md:block lg:left-6">
          <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-amber-300/85">
            <Sparkles className="h-3 w-3" />
            Orbiting in the Night Air · {activePassages[0].book}
          </div>
          <p className="line-clamp-2 font-serif text-[13.5px] italic leading-snug text-[#f4e8d2]/90">
            “{activePassages[0].ribbonLine}”
          </p>
        </div>
      )}

      {/* Split-Screen Atmospheric Dialogue Salon */}
      {selectedCharacter && (
        <LivingProseChat
          key={`${currentAct.id}:${selectedCharacter.id}`}
          act={currentAct}
          character={selectedCharacter}
          onClose={() => setSelectedCharacter(null)}
          onPassagesUpdated={handlePassagesUpdated}
        />
      )}

      {/* Bottom Act Chronology & Character Waypoint Bar */}
      <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-3 sm:px-5 sm:pb-4">
        <div className="pointer-events-auto mx-auto flex max-w-6xl flex-col gap-2 rounded-2xl border border-amber-300/22 bg-[#0a0d1a]/82 px-3 py-2.5 shadow-[0_12px_40px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:px-4">
          {/* Top row: Character Waypoint Pills for the Active Act */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/12 pb-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 hidden text-[10px] font-medium uppercase tracking-[0.18em] text-amber-200/55 lg:inline">
                Waypoints:
              </span>
              {currentAct.characters.map((char) => {
                const isSelected = selectedCharacter?.id === char.id;
                const isVisited = visitedSet.has(`${currentAct.id}:${char.id}`);
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => handleSelectCharacter(char)}
                    className={`group inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs transition-all ${
                      isSelected
                        ? "border-amber-300/75 bg-amber-300/22 text-amber-50 shadow-[0_0_18px_rgba(245,193,108,0.28)]"
                        : "border-amber-200/18 bg-[#121629]/70 text-amber-100/85 hover:border-amber-300/45 hover:bg-amber-300/12"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isSelected
                          ? "bg-amber-200 shadow-[0_0_8px_#fde68a]"
                          : isVisited
                          ? "bg-amber-400/85"
                          : "bg-amber-200/35 group-hover:bg-amber-300/75"
                      }`}
                    />
                    <span className="font-serif text-[13.5px] font-medium">
                      {char.displayName}
                    </span>
                    <span className="hidden text-[10px] text-amber-200/55 xl:inline">
                      · {char.landmark.split("·")[0].trim()}
                    </span>
                  </button>
                );
              })}
            </div>

            <span className="hidden text-[10px] uppercase tracking-[0.16em] text-amber-200/55 md:inline">
              {currentAct.palette.atmosphereLabel}
            </span>
          </div>

          {/* Bottom row: Strict 4-Act Chronological Stepper */}
          <nav
            aria-label="Act chronology"
            className="grid grid-cols-2 gap-1.5 sm:grid-cols-4"
          >
            {ACTS.map((act) => {
              const active = act.id === activeAct;
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => handleSelectAct(act.id)}
                  className={`flex flex-col rounded-xl border px-3 py-1.5 text-left transition-all ${
                    active
                      ? "border-amber-300/55 bg-gradient-to-r from-amber-300/18 to-amber-200/8 text-amber-50"
                      : "border-transparent bg-white/[0.02] text-amber-100/60 hover:border-amber-200/20 hover:bg-white/[0.05] hover:text-amber-100"
                  }`}
                >
                  <span className="font-display text-sm font-semibold tracking-wide">
                    {act.shortTitle}
                  </span>
                  <span className="truncate text-[10px] tracking-[0.06em] text-amber-200/55">
                    {act.timeAndPlace}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </footer>
    </main>
  );
}
