"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import {
  BookMarked,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Coffee,
  Keyboard,
  MapPin,
  MousePointerClick,
  X,
} from "lucide-react";
import PopUpProseCanvas from "@/components/PopUpProseCanvas";
import FolioChatPanel from "@/components/FolioChatPanel";
import {
  ACTS,
  ALL_ENCOUNTERS,
  getActById,
  type CharacterEncounter,
  type PassageResult,
  type SceneId,
} from "@/lib/storyData";

export default function HomePage() {
  const [activeScene, setActiveScene] = useState<SceneId>("scene1");
  const [selectedEncounter, setSelectedEncounter] = useState<CharacterEncounter | null>(null);
  const [hoveredEncounter, setHoveredEncounter] = useState<CharacterEncounter | null>(null);
  const [visitedIds, setVisitedIds] = useState<Set<string>>(() => new Set());

  const [activePassages, setActivePassages] = useState<PassageResult[]>([]);
  const [proseBurstNonce, setProseBurstNonce] = useState(0);

  const [indexOpen, setIndexOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);

  const currentAct = getActById(activeScene);
  const currentActIdx = ACTS.findIndex((a) => a.id === activeScene);

  const fetchInitialPassages = useCallback(async (encounter: CharacterEncounter) => {
    try {
      const res = await fetch("/api/passages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scene: encounter.scene,
          character: encounter.character,
          query: encounter.suggestedPrompts[0] ?? "",
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { passages?: PassageResult[] };
      if (Array.isArray(data.passages)) {
        setActivePassages(data.passages);
        setProseBurstNonce((n) => n + 1);
      }
    } catch {
      // Quietly ignore if offline
    }
  }, []);

  const handleSelectEncounter = useCallback(
    (encounter: CharacterEncounter) => {
      if (encounter.scene !== activeScene) {
        setActiveScene(encounter.scene);
      }
      setSelectedEncounter(encounter);
      setIndexOpen(false);
      setControlsOpen(false);
      setVisitedIds((prev) => {
        if (prev.has(encounter.id)) return prev;
        const next = new Set(prev);
        next.add(encounter.id);
        return next;
      });
      void fetchInitialPassages(encounter);
    },
    [activeScene, fetchInitialPassages]
  );

  const handleCloseStage = useCallback(() => {
    setSelectedEncounter(null);
    setActivePassages([]);
  }, []);

  const handleSwitchAct = useCallback((nextScene: SceneId) => {
    setSelectedEncounter(null);
    setActivePassages([]);
    setActiveScene(nextScene);
  }, []);

  const handleStepAct = useCallback(
    (delta: -1 | 1) => {
      const nextIdx = (currentActIdx + delta + ACTS.length) % ACTS.length;
      handleSwitchAct(ACTS[nextIdx].id);
    },
    [currentActIdx, handleSwitchAct]
  );

  const handlePassagesResolved = useCallback((passages: PassageResult[], burst: boolean) => {
    setActivePassages(passages);
    if (burst) {
      setProseBurstNonce((n) => n + 1);
    }
  }, []);

  // Escape closes open cutaway stage or HUD popovers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (indexOpen) {
        setIndexOpen(false);
      } else if (controlsOpen) {
        setControlsOpen(false);
      } else if (selectedEncounter) {
        handleCloseStage();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [controlsOpen, handleCloseStage, indexOpen, selectedEncounter]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0d0a08]">
      {/* Full-Viewport 3D Open Pop-Up Book & Rising Living Prose */}
      <PopUpProseCanvas
        activeScene={activeScene}
        selectedEncounter={selectedEncounter}
        visitedIds={visitedIds}
        activePassages={activePassages}
        proseBurstNonce={proseBurstNonce}
        onSelectEncounter={handleSelectEncounter}
        onHoverEncounter={setHoveredEncounter}
      />

      {/* Subtle warm editorial vignette framing the 3D book */}
      <div
        className="pointer-events-none fixed inset-0 z-10"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 54%, rgba(8, 5, 3, 0.56) 100%)",
        }}
      />

      {/* TOP-LEFT: Museum-Grade Gilded Folio Masthead */}
      <header className="pointer-events-none fixed left-6 top-5 z-20 max-w-md select-none">
        <div className="pointer-events-auto inline-flex flex-col">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-[0.22em] text-[#efd59a] drop-shadow-[0_2px_14px_rgba(0,0,0,0.85)]">
            SKOTOPRIGONYEVSK
          </h1>
          <p className="mt-0.5 font-serif italic text-sm sm:text-[15px] text-[#d5c3a4]/90 drop-shadow-[0_1px_10px_rgba(0,0,0,0.9)]">
            The Living Pop-Up Folio of The Brothers Karamazov
          </p>
          <div className="mt-2 inline-flex w-fit items-center gap-2 rounded-full border border-[#d4af5f]/30 bg-[#140e0b]/75 px-3 py-1 text-[11px] tracking-[0.14em] text-[#dfca9e] backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-[#e3b963]" />
            <span className="uppercase">{currentAct.actLabel}</span>
            <span className="text-[#8f7958]">·</span>
            <span className="font-serif italic text-xs tracking-normal text-[#f2e5cb]">
              {currentAct.timeAndPlace}
            </span>
          </div>
        </div>
      </header>

      {/* TOP-RIGHT: Quiet Editorial Pills (shifted clear when split-screen chat is open) */}
      <nav
        className={`fixed top-5 z-20 flex items-center gap-2 transition-all duration-300 ${
          selectedEncounter ? "right-[480px] lg:right-[520px] hidden md:flex" : "right-6"
        }`}
        aria-label="Folio navigation"
      >
        <button
          type="button"
          onClick={() => {
            setIndexOpen((v) => !v);
            setControlsOpen(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af5f]/30 bg-[#140f0b]/80 px-3.5 py-1.5 text-xs font-medium tracking-wide text-[#e9d8b8] backdrop-blur-md transition hover:border-[#d4af5f]/65 hover:bg-[#1f1610] hover:text-[#fff6e3]"
        >
          <BookMarked className="h-3.5 w-3.5 text-[#d4af5f]" />
          <span>Folio Index</span>
          <span className="ml-0.5 rounded-full bg-[#d4af5f]/20 px-1.5 py-0.2 text-[10px] text-[#f0d28b]">
            {visitedIds.size}/{ALL_ENCOUNTERS.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setControlsOpen((v) => !v);
            setIndexOpen(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af5f]/25 bg-[#140f0b]/80 px-3.5 py-1.5 text-xs font-medium tracking-wide text-[#d9c7a7] backdrop-blur-md transition hover:border-[#d4af5f]/60 hover:bg-[#1f1610] hover:text-[#fff6e3]"
        >
          <Compass className="h-3.5 w-3.5 text-[#d4af5f]" />
          <span>Controls</span>
        </button>

        <a
          href="https://www.buymeacoffee.com/jasonshang"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af5f]/20 bg-[#140f0b]/75 px-3 py-1.5 text-xs text-[#cbb899] backdrop-blur-md transition hover:border-[#d4af5f]/55 hover:text-[#f7e3b2]"
        >
          <Coffee className="h-3.5 w-3.5 text-[#d4af5f]" />
          <span>Support</span>
        </a>
      </nav>

      {/* Subtle Hover Prompt Banner when gliding over a pop-up building */}
      {hoveredEncounter && !selectedEncounter && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-20 -translate-x-1/2">
          <div className="flex items-center gap-2.5 rounded-full border border-[#d4af5f]/40 bg-[#150f0b]/88 px-4 py-1.5 text-xs text-[#f2e4c7] shadow-lg backdrop-blur-md">
            <MousePointerClick className="h-3.5 w-3.5 text-[#e4be6a]" />
            <span className="font-serif italic text-sm">{hoveredEncounter.displayName}</span>
            <span className="text-[#8e785a]">·</span>
            <span className="text-[#cbb899]">{hoveredEncounter.landmark}</span>
            <span className="text-[10px] uppercase tracking-widest text-[#d4af5f]">
              Click to open stage
            </span>
          </div>
        </div>
      )}

      {/* CONTROLS POPOVER */}
      {controlsOpen && (
        <div className="fixed right-6 top-16 z-40 w-80 rounded-2xl border border-[#d4af5f]/35 vellum-panel p-5 shadow-2xl">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold tracking-wider text-[#f3dfb0]">
              Exploring the Pop-Up Folio
            </h2>
            <button
              type="button"
              onClick={() => setControlsOpen(false)}
              className="rounded-full p-1 text-[#b8a17d] hover:text-[#fff3d6]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <ul className="space-y-2.5 text-xs text-[#dfd0b5]">
            <li className="flex items-start gap-2.5">
              <MousePointerClick className="mt-0.5 h-4 w-4 shrink-0 text-[#d4af5f]" />
              <span>
                <strong className="text-[#f7ead1]">Click any pop-up building</strong> to glide to
                street level, swing open its paper facade, and summon living prose off the page.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Keyboard className="mt-0.5 h-4 w-4 shrink-0 text-[#d4af5f]" />
              <span>
                <strong className="text-[#f7ead1]">W A S D / Arrow keys</strong> glide smoothly
                along the inked lanes of Skotoprigonyevsk.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Compass className="mt-0.5 h-4 w-4 shrink-0 text-[#d4af5f]" />
              <span>
                <strong className="text-[#f7ead1]">Drag to orbit · Scroll to zoom</strong> from the
                open-book folio down to the wooden eaves. Press{" "}
                <strong className="text-[#f7ead1]">Esc</strong> to step back.
              </span>
            </li>
          </ul>
        </div>
      )}

      {/* FOLIO INDEX CHRONOLOGICAL TRACKER MODAL */}
      {indexOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          onClick={() => setIndexOpen(false)}
        >
          <div
            className="folio-scroll relative max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#d4af5f]/35 vellum-panel p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-start justify-between border-b border-[#d4af5f]/20 pb-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#d4af5f]">
                  Chronological Table of Encounters
                </p>
                <h2 className="mt-1 font-display text-3xl font-semibold text-[#f7ecd7]">
                  The Folio Index · {visitedIds.size} of {ALL_ENCOUNTERS.length} Visited
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIndexOpen(false)}
                className="rounded-full border border-[#d4af5f]/30 p-1.5 text-[#cbb899] transition hover:border-[#d4af5f]/70 hover:text-[#fff6e3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-6">
              {ACTS.map((act) => (
                <section key={act.id}>
                  <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-xl font-semibold text-[#efd59a]">
                      {act.actLabel} — {act.title}
                    </h3>
                    <span className="font-serif italic text-xs text-[#b8a27f]">
                      {act.timeAndPlace} · {act.russianTitle}
                    </span>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {act.characters.map((enc) => {
                      const visited = visitedIds.has(enc.id);
                      const isActive = selectedEncounter?.id === enc.id;
                      return (
                        <button
                          key={enc.id}
                          type="button"
                          onClick={() => handleSelectEncounter(enc)}
                          className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                            isActive
                              ? "border-[#d4af5f] bg-[#2c1f14]"
                              : "border-[#d4af5f]/20 bg-[#17110d]/85 hover:border-[#d4af5f]/55 hover:bg-[#221911]"
                          }`}
                        >
                          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border border-[#d4af5f]/50">
                            <Image
                              src={enc.avatar}
                              alt={enc.displayName}
                              fill
                              sizes="44px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="truncate font-display text-base font-semibold text-[#f5ead6]">
                                {enc.displayName}
                              </span>
                              {visited && (
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#e6be68]" />
                              )}
                            </div>
                            <p className="truncate text-[11px] text-[#cbb899]">{enc.landmark}</p>
                            <span className="mt-1 inline-block rounded-full border border-[#d4af5f]/30 bg-[#d4af5f]/10 px-2 py-0.5 text-[10px] text-[#ebd093]">
                              {enc.roleBadge}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM-CENTER: Sleek Chapter Page-Turn Ribbon & Active Act Landmark Keys */}
      <footer
        className={`fixed bottom-4 z-20 transition-all duration-300 ${
          selectedEncounter
            ? "left-4 right-4 md:left-6 md:right-[500px] lg:right-[530px]"
            : "left-1/2 w-[calc(100%-2rem)] max-w-4xl -translate-x-1/2"
        }`}
      >
        <div className="rounded-2xl border border-[#d4af5f]/30 bg-[#140e0b]/86 px-3.5 py-2.5 shadow-[0_14px_45px_rgba(0,0,0,0.72)] backdrop-blur-xl">
          {/* Row 1: Mechanical Act Page-Turn Tabs */}
          <div className="flex items-center justify-between gap-2 border-b border-[#d4af5f]/15 pb-2">
            <button
              type="button"
              onClick={() => handleStepAct(-1)}
              title="Turn page to previous Act"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#d4af5f]/25 text-[#d7c29e] transition hover:border-[#d4af5f]/65 hover:text-[#fff4da]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex flex-1 items-center justify-center gap-1 sm:gap-2 overflow-x-auto">
              {ACTS.map((act) => {
                const isCurrent = act.id === activeScene;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => handleSwitchAct(act.id)}
                    className={`group flex items-center gap-1.5 rounded-full px-3 py-1 text-xs transition whitespace-nowrap ${
                      isCurrent
                        ? "border border-[#d4af5f]/70 bg-[#d4af5f]/20 text-[#fae7ba] shadow-[0_0_16px_rgba(212,175,95,0.2)]"
                        : "border border-transparent text-[#b8a382] hover:border-[#d4af5f]/30 hover:text-[#f0dfc0]"
                    }`}
                  >
                    <span className="font-display text-sm font-semibold">{act.actLabel}</span>
                    <span className="hidden lg:inline font-serif italic text-xs opacity-85">
                      {act.title}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => handleStepAct(1)}
              title="Turn page to next Act"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#d4af5f]/25 text-[#d7c29e] transition hover:border-[#d4af5f]/65 hover:text-[#fff4da]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Row 2: Active Act Landmark Keys (exact canonical characters for this Act) */}
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            {currentAct.characters.map((enc) => {
              const isOpen = selectedEncounter?.id === enc.id;
              const isVisited = visitedIds.has(enc.id);
              return (
                <button
                  key={enc.id}
                  type="button"
                  onClick={() => handleSelectEncounter(enc)}
                  className={`group flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition ${
                    isOpen
                      ? "border-[#e5c16c] bg-[#2e2114] text-[#fff6e3] shadow-[0_0_18px_rgba(229,193,108,0.24)]"
                      : "border-[#d4af5f]/20 bg-[#1a130e]/80 text-[#dfd0b6] hover:border-[#d4af5f]/55 hover:bg-[#241a12]"
                  }`}
                >
                  <div className="relative h-7 w-7 shrink-0 overflow-hidden rounded-full border border-[#d4af5f]/50">
                    <Image
                      src={enc.avatar}
                      alt={enc.displayName}
                      fill
                      sizes="28px"
                      className="object-cover"
                    />
                  </div>
                  <div className="leading-tight">
                    <div className="flex items-center gap-1.5">
                      <span className="font-display text-sm font-semibold">{enc.displayName}</span>
                      {isVisited && (
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-[#e6bf67]"
                          title="Visited"
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-[#b8a27f]">
                      <MapPin className="h-2.5 w-2.5 text-[#d4af5f]/80" />
                      <span>{enc.shortLandmark}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </footer>

      {/* SPLIT-SCREEN OPEN-FOLIO DIALOGUE PANEL */}
      {selectedEncounter && (
        <FolioChatPanel
          key={selectedEncounter.id}
          act={getActById(selectedEncounter.scene)}
          encounter={selectedEncounter}
          initialPassages={activePassages}
          onClose={handleCloseStage}
          onPassagesResolved={handlePassagesResolved}
        />
      )}
    </main>
  );
}
