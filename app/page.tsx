"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import KirigamiBookCanvas, {
  type RibbonQuoteData,
} from "@/components/KirigamiBookCanvas";
import KirigamiChatPanel from "@/components/KirigamiChatPanel";
import {
  ACTS,
  type CharacterEncounter,
  type SceneId,
} from "@/lib/storyData";

export default function Home() {
  const [scene, setScene] = useState<SceneId>("scene1");
  const [activeCharacter, setActiveCharacter] =
    useState<CharacterEncounter | null>(null);
  const [ribbonQuote, setRibbonQuote] = useState<RibbonQuoteData | null>(null);

  const actIndex = ACTS.findIndex((a) => a.id === scene);

  const handleSelectScene = useCallback((nextScene: SceneId) => {
    setScene(nextScene);
    setActiveCharacter(null);
    setRibbonQuote(null);
  }, []);

  const handleStepAct = useCallback(
    (delta: -1 | 1) => {
      const nextIndex = (actIndex + delta + ACTS.length) % ACTS.length;
      handleSelectScene(ACTS[nextIndex].id);
    },
    [actIndex, handleSelectScene]
  );

  const handleSelectCharacter = useCallback((encounter: CharacterEncounter) => {
    setActiveCharacter(encounter);
    setRibbonQuote({
      quote: encounter.fallbackQuote,
      attribution: `— ${encounter.displayName}`,
    });
  }, []);

  const handleCloseChat = useCallback(() => {
    setActiveCharacter(null);
    setRibbonQuote(null);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && activeCharacter) {
        handleCloseChat();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeCharacter, handleCloseChat]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#120c08]">
      {/* Full-Viewport Open-Air Kirigami Book Stage */}
      <KirigamiBookCanvas
        scene={scene}
        activeCharacter={activeCharacter}
        onSelectCharacter={handleSelectCharacter}
        ribbonQuote={ribbonQuote}
      />

      {/* 1. Top-Left Masthead — Always completely unobstructed */}
      <header className="pointer-events-none fixed left-6 top-5 z-30 select-none">
        <h1
          className="font-display text-[26px] sm:text-[32px] font-semibold tracking-[0.16em] text-[#f3cf80]"
          style={{
            textShadow: "0 2px 18px rgba(0, 0, 0, 0.85)",
          }}
        >
          SKOTOPRIGONYEVSK
        </h1>
        <p className="mt-0.5 font-serif text-[14px] italic tracking-[0.02em] text-[#e7d0a6]/85">
          Click any character on the page to speak
        </p>
      </header>

      {/* 2. Top-Right Quiet Support Link — Zero extra HUD clutter */}
      {!activeCharacter && (
        <a
          href="https://www.buymeacoffee.com/jasonshang"
          target="_blank"
          rel="noopener noreferrer"
          className="fixed right-6 top-6 z-30 rounded-full border border-[#c99d4e]/35 bg-[#170f0a]/75 px-3.5 py-1.5 text-xs tracking-[0.06em] text-[#dec084] backdrop-blur-sm transition-colors hover:border-[#ebd08f]/75 hover:text-[#fff1cc]"
        >
          Support
        </a>
      )}

      {/* 3. Bottom-Center Minimal Ornate Act Bar (matches reference brass ribbon) */}
      <nav
        aria-label="Novel Acts"
        className={`fixed bottom-5 z-30 flex items-center gap-1.5 rounded-full border border-[#c99d4e]/55 bg-[#160e09]/90 px-2.5 py-1.5 shadow-[0_10px_34px_rgba(0,0,0,0.78)] backdrop-blur-md transition-all duration-300 ${
          activeCharacter
            ? "left-1/2 -translate-x-1/2 lg:left-[29%]"
            : "left-1/2 -translate-x-1/2"
        }`}
      >
        <button
          type="button"
          onClick={() => handleStepAct(-1)}
          aria-label="Previous Act"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#c99d4e]/40 text-[#e4be70] transition-colors hover:border-[#f4d182] hover:bg-[#2a1b10] hover:text-[#fff3cf] cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-1">
          {ACTS.map((act) => {
            const isCurrent = act.id === scene;
            return (
              <button
                key={act.id}
                type="button"
                onClick={() => handleSelectScene(act.id)}
                className={`rounded-full px-3.5 py-1.5 font-serif text-[13.5px] tracking-[0.02em] whitespace-nowrap transition-all cursor-pointer ${
                  isCurrent
                    ? "border border-[#f5cf7b] bg-gradient-to-b from-[#f0c86e] to-[#c48d36] font-semibold text-[#1e1208] shadow-[0_0_20px_rgba(240,196,98,0.48)]"
                    : "border border-transparent text-[#e2c99a]/85 hover:border-[#c99d4e]/45 hover:bg-[#25180f] hover:text-[#fff0cb]"
                }`}
              >
                <span className="hidden md:inline">{act.shortLabel}</span>
                <span className="md:hidden">Act {act.roman}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => handleStepAct(1)}
          aria-label="Next Act"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#c99d4e]/40 text-[#e4be70] transition-colors hover:border-[#f4d182] hover:bg-[#2a1b10] hover:text-[#fff3cf] cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </nav>

      {/* Right-Hand Ornate Gold-Bordered Dialogue Salon */}
      {activeCharacter && (
        <KirigamiChatPanel
          key={activeCharacter.id}
          encounter={activeCharacter}
          onClose={handleCloseChat}
          onRibbonQuote={setRibbonQuote}
        />
      )}
    </main>
  );
}
