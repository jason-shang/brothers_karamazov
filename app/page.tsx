"use client";

import React, { useCallback, useEffect, useState } from "react";
import PuppetTheatreCanvas from "@/components/PuppetTheatreCanvas";
import Playbill from "@/components/Playbill";
import TheatreChatPanel from "@/components/TheatreChatPanel";
import { findEncounter, getActById, type SceneId } from "@/lib/storyData";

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
      <PuppetTheatreCanvas
        sceneId={sceneId}
        selectedCharacter={selectedCharacter}
        isSpeaking={isSpeaking}
        onSelectCharacter={handleSelectCharacter}
      />

      <header className="pointer-events-none fixed left-4 top-4 z-20 sm:left-7 sm:top-6">
        <p className="theatre-caption">
          {activeEncounter
            ? `${activeAct.numeral} · ${activeEncounter.landmark}`
            : "Click any puppet on stage to speak"}
        </p>
      </header>

      <a
        href="https://www.buymeacoffee.com/jasonshang"
        target="_blank"
        rel="noopener noreferrer"
        className="patron-link fixed right-4 top-4 z-20 sm:right-7 sm:top-6"
      >
        Patron of the theatre <span aria-hidden="true">↗</span>
      </a>

      {!activeEncounter && (
        <div className="fixed bottom-3 left-1/2 z-20 w-max max-w-[97vw] -translate-x-1/2 sm:bottom-5">
          <Playbill sceneId={sceneId} onSelectAct={handleSelectAct} />
        </div>
      )}

      {activeEncounter && (
        <TheatreChatPanel
          key={`${activeEncounter.sceneId}:${activeEncounter.characterKey}`}
          encounter={activeEncounter}
          timeLabel={activeAct.timeLabel}
          onClose={handleCloseDialogue}
          onSelectAct={handleSelectAct}
          onSelectCharacter={handleSelectCharacter}
          onSpeakingChange={setIsSpeaking}
        />
      )}
    </main>
  );
}
