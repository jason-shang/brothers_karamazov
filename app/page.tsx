"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Compass,
  Volume2,
  VolumeX,
  Heart,
  Eye,
  X,
  ChevronRight,
  Footprints,
} from "lucide-react";
import LanternPolyphonicCanvas from "@/components/LanternPolyphonicCanvas";
import LanternChatPanel from "@/components/LanternChatPanel";
import { SpatialAudioEngine } from "@/lib/spatialAudio";
import {
  ACTS,
  getActById,
  LENS_ORDER,
  LENSES,
  type LensId,
  type SceneId,
} from "@/lib/storyData";

export default function Home() {
  const [scene, setScene] = useState<SceneId>("scene1");
  const [lens, setLens] = useState<LensId>("alyosha");
  const [activeCharacter, setActiveCharacter] = useState<string | null>(null);
  const [walkTargetCharacter, setWalkTargetCharacter] = useState<string | null>(
    null
  );
  const [walkNonce, setWalkNonce] = useState(0);
  const [isStreaming, setIsStreaming] = useState(false);

  const [soundEnabled, setSoundEnabled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [nearestLandmark, setNearestLandmark] = useState<{
    label: string;
    whisper: string;
  }>({
    label: ACTS[0].characters[2].landmark,
    whisper: ACTS[0].subtitle,
  });
  const [whisperBanner, setWhisperBanner] = useState<string | null>(null);

  const audioEngineRef = useRef<SpatialAudioEngine | null>(null);
  const whisperTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevStreamingRef = useRef(false);

  const currentAct = getActById(scene);
  const currentLens = LENSES[lens];

  const showWhisper = useCallback((message: string) => {
    setWhisperBanner(message);
    if (whisperTimerRef.current) {
      clearTimeout(whisperTimerRef.current);
    }
    whisperTimerRef.current = setTimeout(() => {
      setWhisperBanner(null);
    }, 4200);
  }, []);

  useEffect(() => {
    return () => {
      if (whisperTimerRef.current) {
        clearTimeout(whisperTimerRef.current);
      }
      audioEngineRef.current?.dispose();
      audioEngineRef.current = null;
    };
  }, []);

  const handleSelectLens = useCallback(
    (nextLens: LensId, silent = false) => {
      setLens(nextLens);
      audioEngineRef.current?.setLens(nextLens);
      if (!silent) {
        const def = LENSES[nextLens];
        showWhisper(`${def.name}'s Lens — ${def.title}`);
      }
    },
    [showWhisper]
  );

  const handleSelectAct = useCallback(
    (nextScene: SceneId) => {
      const nextAct = getActById(nextScene);
      setScene(nextScene);
      setActiveCharacter(null);
      setWalkTargetCharacter(null);
      setDrawerOpen(false);
      // Suggest & tune to the Act's thematically resonant starting lens (freely switchable anytime)
      setLens(nextAct.defaultLens);
      audioEngineRef.current?.setScene(nextScene);
      audioEngineRef.current?.setLens(nextAct.defaultLens);
      setNearestLandmark({
        label: nextAct.title,
        whisper: nextAct.subtitle,
      });
      showWhisper(`Act ${nextAct.roman}: ${nextAct.lensSuggestionNote}`);
    },
    [showWhisper]
  );

  const handleToggleSound = useCallback(async () => {
    if (!audioEngineRef.current) {
      audioEngineRef.current = new SpatialAudioEngine();
    }
    const engine = audioEngineRef.current;
    if (engine.isEnabled()) {
      engine.disable();
      setSoundEnabled(false);
      showWhisper("Spatial soundscape muted");
    } else {
      const ok = await engine.enable(scene, lens);
      setSoundEnabled(ok);
      if (ok) {
        showWhisper("3D spatial winter soundscape active — follow the voices");
      }
    }
  }, [scene, lens, showWhisper]);

  const handleBeaconClick = useCallback((characterId: string) => {
    setDrawerOpen(false);
    setWalkTargetCharacter(characterId);
    setWalkNonce((n) => n + 1);
  }, []);

  const handleSelectCharacter = useCallback((characterId: string) => {
    setActiveCharacter(characterId);
  }, []);

  const handleNearestChange = useCallback((label: string, whisper: string) => {
    setNearestLandmark({ label, whisper });
  }, []);

  const handleStreamingChange = useCallback((streaming: boolean) => {
    setIsStreaming(streaming);
    if (streaming && !prevStreamingRef.current) {
      audioEngineRef.current?.playLanternPulse();
    }
    prevStreamingRef.current = streaming;
  }, []);

  // Global keyboard shortcuts: 1-3 switch Polyphonic Lens, Esc closes overlays, M toggles sound
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA";

      if (e.key === "Escape") {
        if (activeCharacter) {
          setActiveCharacter(null);
        } else if (drawerOpen) {
          setDrawerOpen(false);
        }
        return;
      }

      if (typing) return;

      if (e.key === "1") {
        handleSelectLens("alyosha");
      } else if (e.key === "2") {
        handleSelectLens("ivan");
      } else if (e.key === "3") {
        handleSelectLens("dmitri");
      } else if (e.key === "m" || e.key === "M") {
        void handleToggleSound();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeCharacter, drawerOpen, handleSelectLens, handleToggleSound]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#070910]">
      {/* Full-bleed First-Person 3D Nocturnal Skotoprigonyevsk + Polyphonic Lens Shaders */}
      <LanternPolyphonicCanvas
        scene={scene}
        lens={lens}
        activeCharacterId={activeCharacter}
        walkTargetCharacterId={walkTargetCharacter}
        walkRequestNonce={walkNonce}
        isStreaming={isStreaming}
        isChatOpen={Boolean(activeCharacter)}
        audioEngineRef={audioEngineRef}
        onSelectCharacter={handleSelectCharacter}
        onNearestLandmarkChange={handleNearestChange}
      />

      {/* TOP-LEFT ATMOSPHERIC TITLE & WHISPERED LANDMARK HUD */}
      <header className="pointer-events-none fixed left-6 top-5 z-20 max-w-md select-none">
        <h1 className="font-display text-2xl font-medium tracking-[0.26em] text-[#f5ecda] drop-shadow-[0_2px_14px_rgba(0,0,0,0.85)] sm:text-[26px]">
          SKOTOPRIGONYEVSK
        </h1>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-sans text-[11px] uppercase tracking-[0.16em] text-[#cbbca1]/90">
          <span style={{ color: currentLens.accentHex }}>
            Act {currentAct.roman}
          </span>
          <span className="opacity-40">·</span>
          <span>{currentAct.title}</span>
          <span className="opacity-40">·</span>
          <span className="text-[#a89b84]">{currentAct.timeLabel}</span>
        </div>
        <p className="mt-1.5 font-serif text-[14px] italic leading-snug text-[#ded3be]/85 drop-shadow-[0_1px_10px_rgba(0,0,0,0.9)]">
          {nearestLandmark.label} — {nearestLandmark.whisper}
        </p>
      </header>

      {/* TOP-RIGHT MINIMAL CONTROLS: SOUND, ACT I-IV COMPASS DRAWER, SUPPORT */}
      <nav
        aria-label="Scene navigation and audio controls"
        className="fixed right-6 top-5 z-20 flex items-center gap-2"
      >
        <button
          type="button"
          onClick={() => void handleToggleSound()}
          title="Toggle 3D spatial Web Audio (M)"
          className="brass-panel inline-flex items-center gap-2 rounded-sm border border-[#d9bc88]/25 px-3 py-2 font-sans text-[11px] uppercase tracking-[0.14em] text-[#e7dcc7] backdrop-blur-md transition-all hover:border-[#e6c37a]/60"
        >
          {soundEnabled ? (
            <>
              <Volume2 className="h-3.5 w-3.5" style={{ color: currentLens.accentHex }} />
              <span>Sound</span>
              <span className="ml-0.5 flex h-3 items-end gap-[2px]" aria-hidden="true">
                <span
                  className="animate-sound-bar-1 h-full w-[2px] origin-bottom rounded-full"
                  style={{ backgroundColor: currentLens.accentHex }}
                />
                <span
                  className="animate-sound-bar-2 h-full w-[2px] origin-bottom rounded-full"
                  style={{ backgroundColor: currentLens.accentHex }}
                />
                <span
                  className="animate-sound-bar-3 h-full w-[2px] origin-bottom rounded-full"
                  style={{ backgroundColor: currentLens.accentHex }}
                />
              </span>
            </>
          ) : (
            <>
              <VolumeX className="h-3.5 w-3.5 text-[#9d907a]" />
              <span className="text-[#b8ab93]">Sound</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          className="brass-panel inline-flex items-center gap-2 rounded-sm border border-[#d9bc88]/30 px-3.5 py-2 font-sans text-[11px] uppercase tracking-[0.14em] text-[#f0e5d1] backdrop-blur-md transition-all hover:border-[#e6c37a]/65"
        >
          <Compass className="h-3.5 w-3.5" style={{ color: currentLens.accentHex }} />
          <span>Act {currentAct.roman}–IV</span>
        </button>

        <a
          href="https://www.buymeacoffee.com/jasonshang"
          target="_blank"
          rel="noopener noreferrer"
          className="brass-panel hidden items-center gap-1.5 rounded-sm border border-[#d9bc88]/20 px-3 py-2 font-sans text-[11px] uppercase tracking-[0.14em] text-[#cbbca0] backdrop-blur-md transition-all hover:border-[#e6c37a]/55 hover:text-[#f5ecda] sm:inline-flex"
        >
          <Heart className="h-3 w-3 text-[#d9a65d]" />
          <span>Support</span>
        </a>
      </nav>

      {/* FLOATING WHISPER TOAST ON ACT / LENS TRANSITIONS */}
      {whisperBanner && !activeCharacter && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-20 -translate-x-1/2">
          <div
            className="brass-panel rounded-sm border px-4 py-1.5 font-serif text-[14px] italic text-[#f2e8d5] backdrop-blur-md"
            style={{ borderColor: `${currentLens.accentHex}55` }}
          >
            {whisperBanner}
          </div>
        </div>
      )}

      {/* ACT I–IV CHRONICLE & LANDMARK COMPASS DRAWER */}
      {drawerOpen && (
        <div className="fixed inset-0 z-30 flex justify-end">
          <button
            type="button"
            aria-label="Close Act compass drawer"
            onClick={() => setDrawerOpen(false)}
            className="flex-1 bg-black/45 backdrop-blur-[2px]"
          />
          <aside className="lantern-scroll relative flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-[#d9bc88]/25 bg-[#090c14]/94 p-6 text-[#f0e6d2] shadow-2xl backdrop-blur-xl">
            <div className="flex items-center justify-between border-b border-[#d9bc88]/15 pb-4">
              <div>
                <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-[#a79980]">
                  Chronicle &amp; Compass
                </p>
                <h2 className="mt-1 font-display text-2xl font-medium tracking-[0.06em] text-[#f7efe0]">
                  Acts of Skotoprigonyevsk
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-sm border border-[#d9bc88]/20 p-2 text-[#b8aa90] hover:border-[#d9bc88]/55 hover:text-[#f6ecd9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-3.5">
              {ACTS.map((act) => {
                const isCurrent = act.id === scene;
                const actLens = LENSES[act.defaultLens];
                return (
                  <div
                    key={act.id}
                    className={`rounded-sm border p-4 transition-all ${
                      isCurrent
                        ? "bg-[#131928]/90"
                        : "border-[#d9bc88]/15 bg-[#0d111c]/70 hover:border-[#d9bc88]/40"
                    }`}
                    style={
                      isCurrent
                        ? { borderColor: `${actLens.accentHex}88` }
                        : undefined
                    }
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectAct(act.id)}
                      className="w-full text-left"
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="font-sans text-[10px] font-medium uppercase tracking-[0.18em]"
                          style={{ color: actLens.accentHex }}
                        >
                          Act {act.roman} · {act.timeLabel}
                        </span>
                        <span className="font-sans text-[10px] uppercase tracking-[0.12em] text-[#9b8e78]">
                          Suggested: {actLens.name}
                        </span>
                      </div>
                      <h3 className="mt-1 font-display text-xl font-medium text-[#f6eddc]">
                        {act.title}
                      </h3>
                      <p className="mt-1 font-serif text-[14px] italic text-[#c9bda7]">
                        {act.subtitle}
                      </p>
                    </button>

                    <div className="mt-3 space-y-1.5 border-t border-[#d9bc88]/12 pt-2.5">
                      {act.characters.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            if (act.id !== scene) {
                              handleSelectAct(act.id);
                            } else {
                              setDrawerOpen(false);
                            }
                            setTimeout(() => {
                              handleBeaconClick(c.id);
                            }, 80);
                          }}
                          className="group flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left transition-colors hover:bg-[#1a2235]/80"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="relative h-7 w-7 overflow-hidden rounded-full border border-[#d9bc88]/35">
                              <Image
                                src={c.avatar}
                                alt={c.displayName}
                                fill
                                sizes="28px"
                                className="object-cover"
                              />
                            </div>
                            <div>
                              <p className="font-display text-[14px] font-medium text-[#f2e8d6]">
                                {c.displayName}
                              </p>
                              <p className="font-sans text-[10px] tracking-[0.06em] text-[#9e917b]">
                                {c.landmark}
                              </p>
                            </div>
                          </div>
                          <ChevronRight className="h-3.5 w-3.5 text-[#8f826d] transition-transform group-hover:translate-x-0.5 group-hover:text-[#e6c37a]" />
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 border-t border-[#d9bc88]/15 pt-4 text-center">
              <a
                href="https://www.buymeacoffee.com/jasonshang"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-serif text-[14px] italic text-[#cfb88e] hover:text-[#f2d291]"
              >
                <Heart className="h-3.5 w-3.5" />
                Support the Skotoprigonyevsk chronicle
              </a>
            </div>
          </aside>
        </div>
      )}

      {/* BOTTOM-CENTER: ACTIVE ACT VOICE BEACONS + ANTIQUE-BRASS POLYPHONIC LENS SWITCHER */}
      {!activeCharacter && (
        <footer className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex flex-col items-center gap-2.5 px-4">
          {/* Compact Act Character Lantern-Beacon Strip */}
          <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1.5">
            {currentAct.characters.map((char) => {
              const isSpectralHint = Boolean(char.spectralShift) && lens !== "ivan";
              return (
                <button
                  key={`${scene}:${char.id}`}
                  type="button"
                  onClick={() => handleBeaconClick(char.id)}
                  title={`${char.displayName} — ${char.landmark}`}
                  className="brass-panel group inline-flex items-center gap-2 rounded-full border border-[#d9bc88]/25 py-1 pl-1.5 pr-3 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#e6c37a]/65"
                >
                  <div className="relative h-6 w-6 overflow-hidden rounded-full border border-[#d9bc88]/40">
                    <Image
                      src={char.avatar}
                      alt={char.displayName}
                      fill
                      sizes="24px"
                      className="object-cover"
                    />
                  </div>
                  <div className="text-left">
                    <span className="flex items-center gap-1.5 font-display text-[13px] font-medium leading-none text-[#f4ead8]">
                      <span
                        className="inline-block h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: char.beaconColor,
                          boxShadow: `0 0 8px ${char.beaconColor}`,
                        }}
                      />
                      {char.shortName}
                    </span>
                    <span className="mt-0.5 block font-sans text-[9px] uppercase tracking-[0.09em] text-[#a59881]">
                      {isSpectralHint ? "Apparition · Lens 2" : char.roleBadge}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Sleek Antique-Brass Polyphonic Lens Switcher */}
          <div className="pointer-events-auto flex flex-col items-center">
            <div
              className="brass-panel flex items-center gap-1 rounded-sm border p-1 backdrop-blur-xl"
              style={{ borderColor: `${currentLens.accentHex}45` }}
              role="radiogroup"
              aria-label="Polyphonic Lantern Lens"
            >
              <span className="hidden items-center gap-1.5 px-2.5 font-sans text-[10px] uppercase tracking-[0.18em] text-[#a69880] md:inline-flex">
                <Eye className="h-3 w-3" style={{ color: currentLens.accentHex }} />
                Lens
              </span>

              {LENS_ORDER.map((id) => {
                const def = LENSES[id];
                const selected = lens === id;
                const isActSuggested = currentAct.defaultLens === id;

                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => handleSelectLens(id)}
                    style={
                      selected
                        ? {
                            borderColor: `${def.accentHex}90`,
                            backgroundColor: `${def.accentHex}22`,
                            boxShadow: `0 0 18px ${def.accentHex}28`,
                          }
                        : undefined
                    }
                    className={`relative flex items-center gap-2 rounded-sm border px-3.5 py-1.5 transition-all duration-300 ${
                      selected
                        ? "text-[#fbf3e4]"
                        : "border-transparent text-[#b8aa91] hover:border-[#d9bc88]/25 hover:text-[#efe5d2]"
                    }`}
                  >
                    <span
                      className="inline-flex h-4 w-4 items-center justify-center rounded-full border font-sans text-[10px]"
                      style={{
                        borderColor: selected
                          ? def.accentHex
                          : "rgba(217, 188, 136, 0.3)",
                        color: selected ? def.secondaryHex : "#a4967f",
                      }}
                    >
                      {def.keyHint}
                    </span>
                    <div className="text-left">
                      <span className="block font-display text-[15px] font-medium leading-none tracking-[0.04em]">
                        {def.name}
                      </span>
                      <span className="hidden font-sans text-[9px] tracking-[0.06em] text-[#b4a68e] sm:block">
                        {def.title}
                      </span>
                    </div>
                    {isActSuggested && !selected && (
                      <span
                        className="h-1.5 w-1.5 rounded-full opacity-75"
                        style={{ backgroundColor: def.accentHex }}
                        title={`Suggested lens for Act ${currentAct.roman}`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Quiet Epigraph & First-Person Walk Controls Whisper */}
            <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 text-center font-sans text-[10px] tracking-[0.11em] text-[#a79a84]/85 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
              <span className="inline-flex items-center gap-1">
                <Footprints className="h-3 w-3 opacity-70" />
                WASD / Arrows walk · Click snow or voices
              </span>
              <span className="hidden opacity-40 sm:inline">·</span>
              <span className="hidden font-serif text-[12px] italic text-[#d8ccb7]/85 md:inline">
                &ldquo;{currentLens.epigraph}&rdquo;
              </span>
            </div>
          </div>
        </footer>
      )}

      {/* SPLIT-SCREEN CONVERSATION OVERLAY (LANTERN SCENE REMAINS ALIVE BEHIND/BESIDE) */}
      {activeCharacter && (
        <LanternChatPanel
          key={`${scene}:${activeCharacter}`}
          scene={scene}
          character={activeCharacter}
          lens={lens}
          onClose={() => setActiveCharacter(null)}
          onStreamingChange={handleStreamingChange}
        />
      )}
    </main>
  );
}
