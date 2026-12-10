"use client";

import React, { useCallback, useEffect, useState } from "react";
import PuppetTheatreCanvas from "@/components/PuppetTheatreCanvas";
import TheatreChatPanel from "@/components/TheatreChatPanel";
import { ACTS, findEncounter, getActById, type SceneId } from "@/lib/storyData";

export default function Home() {
  const [sceneId, setSceneId] = useState<SceneId>("scene1");
  const [selectedCharacter, setSelectedCharacter] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const activeAct = getActById(sceneId);
  const activeEncounter = selectedCharacter
    ? findEncounter(sceneId, selectedCharacter) ?? null
    : null;

  const handleSelectAct = useCallback((nextScene: SceneId) => {
    setSelectedCharacter(null);
    setIsSpeaking(false);
    setSceneId(nextScene);
  }, []);

  const handleSelectCharacter = useCallback((characterKey: string) => {
    setSelectedCharacter(characterKey);
  }, []);

  const handleCloseDialogue = useCallback(() => {
    setSelectedCharacter(null);
    setIsSpeaking(false);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && selectedCharacter) {
        handleCloseDialogue();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedCharacter, handleCloseDialogue]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0c0605]">
      {/* Full-Bleed 3D Marionette Puppet Theatre */}
      <PuppetTheatreCanvas
        sceneId={sceneId}
        selectedCharacter={selectedCharacter}
        isSpeaking={isSpeaking}
        onSelectCharacter={handleSelectCharacter}
      />

      {/* Top-Left: Clean Gilded Title & Single Guiding Line */}
      <header className="pointer-events-none fixed left-6 top-5 z-20">
        <h1 className="font-display text-2xl font-semibold tracking-[0.18em] text-[#efd089] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] sm:text-[28px]">
          SKOTOPRIGONYEVSK
        </h1>
        <p className="mt-0.5 font-serif-book text-sm italic text-[#e4cfa8]/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
          {activeEncounter
            ? `${activeAct.numeral} · ${activeEncounter.landmark}`
            : "Click any puppet on stage to speak"}
        </p>
      </header>

      {/* Top-Right: Single Quiet Support Link */}
      {!activeEncounter && (
        <a
          href="https://www.buymeacoffee.com/jasonshang"
          target="_blank"
          rel="noopener noreferrer"
          className="fixed right-6 top-5 z-20 rounded-full border border-[#b98d46]/35 bg-[#190b0a]/75 px-3.5 py-1.5 text-xs font-medium tracking-wide text-[#dec494]/90 backdrop-blur-sm transition hover:border-[#e5be6d]/75 hover:bg-[#2a1210]/90 hover:text-[#fdf1d4]"
        >
          Support
        </a>
      )}

      {/* Bottom-Center: Single Minimal Act Curtain Bar */}
      {!activeEncounter && (
        <nav
          aria-label="Theatre Acts"
          className="fixed bottom-4 left-1/2 z-20 flex max-w-[96vw] -translate-x-1/2 flex-nowrap items-center justify-center gap-1 overflow-x-auto rounded-full border border-[#c69a4e]/45 bg-[#170909]/90 px-2 py-1.5 shadow-[0_14px_40px_rgba(0,0,0,0.8)] backdrop-blur-md"
        >
          {ACTS.map((act) => {
            const isActive = act.id === sceneId;
            return (
              <button
                key={act.id}
                type="button"
                onClick={() => handleSelectAct(act.id)}
                className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium tracking-wide transition sm:px-3.5 sm:text-[13px] ${
                  isActive
                    ? "border border-[#ebca7a]/80 bg-gradient-to-b from-[#96222c] to-[#68121a] text-[#fff4de] shadow-[0_0_16px_rgba(235,202,122,0.28)]"
                    : "border border-transparent text-[#d7be94] hover:border-[#b98d46]/40 hover:bg-[#281110] hover:text-[#f8ebd0]"
                }`}
              >
                {act.shortLabel}
              </button>
            );
          })}
        </nav>
      )}

      {/* Right-Side Focused Theatre Box Dialogue Panel */}
      {activeEncounter && (
        <TheatreChatPanel
          key={`${activeEncounter.sceneId}:${activeEncounter.characterKey}`}
          encounter={activeEncounter}
          timeLabel={activeAct.timeLabel}
          onClose={handleCloseDialogue}
          onSpeakingChange={setIsSpeaking}
        />
      )}
    </main>
  );
}
