"use client";

import React, { useCallback, useEffect, useState } from "react";
import KirigamiBookCanvas, {
  type RibbonQuoteData,
} from "@/components/KirigamiBookCanvas";
import KirigamiChatPanel from "@/components/KirigamiChatPanel";
import {
  ACTS,
  getActById,
  getCharactersForScene,
  type CharacterEncounter,
  type SceneId,
} from "@/lib/storyData";

export default function Home() {
  const [isBookOpen, setIsBookOpen] = useState(false);
  const [scene, setScene] = useState<SceneId>("scene1");
  const [activeCharacter, setActiveCharacter] =
    useState<CharacterEncounter | null>(null);
  const [ribbonQuote, setRibbonQuote] = useState<RibbonQuoteData | null>(null);

  const actIndex = ACTS.findIndex((a) => a.id === scene);
  const currentAct = getActById(scene);
  const actCharacters = getCharactersForScene(scene);

  const handleOpenBook = useCallback(() => {
    setIsBookOpen(true);
  }, []);

  const handleCloseBook = useCallback(() => {
    setActiveCharacter(null);
    setRibbonQuote(null);
    setIsBookOpen(false);
  }, []);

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
      attribution: `— ${encounter.fallbackAttribution}`,
    });
  }, []);

  const handleCloseChat = useCallback(() => {
    setActiveCharacter(null);
    setRibbonQuote(null);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isBookOpen && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        handleOpenBook();
        return;
      }
      if (e.key === "Escape" && activeCharacter) {
        handleCloseChat();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isBookOpen, activeCharacter, handleOpenBook, handleCloseChat]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#140c08]">
      {/* Full-Viewport Closed-to-Open 3D Kirigami Book Stage */}
      <KirigamiBookCanvas
        isBookOpen={isBookOpen}
        onOpenBook={handleOpenBook}
        scene={scene}
        activeCharacter={activeCharacter}
        onSelectCharacter={handleSelectCharacter}
      />

      {/* 1. Top-Left Engraved Masthead */}
      <header className="pointer-events-none fixed left-6 top-5 z-30 select-none">
        <h1
          className="font-display text-[25px] sm:text-[31px] font-semibold tracking-[0.16em] text-[#f0cc7e]"
          style={{
            textShadow: "0 2px 18px rgba(0, 0, 0, 0.85)",
          }}
        >
          SKOTOPRIGONYEVSK
        </h1>
        <p className="mt-0.5 font-serif text-[14px] italic tracking-[0.02em] text-[#e5cea4]/85">
          {!isBookOpen
            ? "The Brothers Karamazov · Fyodor Dostoevsky"
            : activeCharacter
            ? `Act ${currentAct.roman} · ${activeCharacter.location}`
            : "Click on any character on the page to talk to them"}
        </p>
      </header>

      {/* Calligraphic Epigraph Strip in safe upper sky zone while conversing */}
      {isBookOpen && activeCharacter && ribbonQuote && (
        <aside
          aria-label="Novel epigraph"
          className="pointer-events-none fixed left-[432px] right-[432px] top-4 z-20 hidden select-none text-center xl:block"
        >
          <div className="mx-auto max-w-[540px] border-y border-[#c99d4e]/40 bg-[#160e09]/85 px-5 py-2 shadow-[0_6px_22px_rgba(0,0,0,0.55)]">
            <p className="font-serif text-[14px] leading-snug italic text-[#f5e3be]/95">
              “{ribbonQuote.quote.replace(/^[“"]|[”"]$/g, "").trim()}”
            </p>
            <p className="mt-0.5 font-display text-[11.5px] tracking-[0.12em] uppercase text-[#d8b16a]/85">
              {ribbonQuote.attribution}
            </p>
          </div>
        </aside>
      )}

      {/* 2. Top-Right Quiet Letterpress Colophon Links */}
      {!activeCharacter && (
        <div className="fixed right-6 top-6 z-30 flex items-center gap-5">
          {isBookOpen && (
            <button
              type="button"
              onClick={handleCloseBook}
              className="border-b border-[#c99d4e]/40 pb-0.5 font-display text-[13px] font-medium uppercase tracking-[0.14em] text-[#d9b87c]/85 transition-colors hover:border-[#f0ce82] hover:text-[#fff0cb] cursor-pointer"
            >
              Close Book
            </button>
          )}
          <a
            href="https://www.buymeacoffee.com/jasonshang"
            target="_blank"
            rel="noopener noreferrer"
            className="border-b border-[#c99d4e]/40 pb-0.5 font-display text-[13px] font-medium uppercase tracking-[0.14em] text-[#d9b87c] transition-colors hover:border-[#f0ce82] hover:text-[#fff0cb]"
          >
            Support
          </a>
        </div>
      )}

      {/* Closed-Book Landing Affordance — Quiet Letterpress Clasp Prompt */}
      {!isBookOpen && (
        <div className="fixed bottom-8 left-1/2 z-30 -translate-x-1/2">
          <button
            type="button"
            onClick={handleOpenBook}
            className="group inline-flex items-center gap-3 rounded-[2px] border border-[#c99d4e]/80 bg-[#1a0f0a]/92 px-7 py-2.5 font-display text-[14px] font-semibold uppercase tracking-[0.18em] text-[#f5dba0] shadow-[0_12px_32px_rgba(0,0,0,0.85),inset_0_0_0_1px_rgba(226,184,102,0.22)] transition-all hover:border-[#f0cf84] hover:bg-[#27150d] hover:text-[#fff2cf] cursor-pointer"
          >
            <span className="text-[#cfa04d] transition-transform duration-300 group-hover:scale-110">
              ❧
            </span>
            <span>Open the Book</span>
            <span className="text-[#cfa04d] transition-transform duration-300 group-hover:scale-110">
              ❧
            </span>
          </button>
        </div>
      )}

      {/* 3. Bottom Bookbinder's Folio Index Strip — Shown once the book is opened */}
      {isBookOpen && (
        <nav
          aria-label="Novel Acts"
          className={`fixed bottom-4 z-30 flex items-stretch rounded-[2px] border border-[#b98d44]/80 bg-[#170f09] shadow-[0_10px_30px_rgba(0,0,0,0.85),inset_0_0_0_1px_rgba(218,176,94,0.22)] transition-all duration-300 ${
            activeCharacter
              ? "left-1/2 -translate-x-1/2 lg:left-[calc((100vw-420px)/2)]"
              : "left-1/2 -translate-x-1/2"
          }`}
        >
          <button
            type="button"
            onClick={() => handleStepAct(-1)}
            aria-label="Previous Act"
            className="flex w-9 items-center justify-center border-r border-[#b98d44]/35 font-display text-[17px] text-[#d9b26a] transition-colors hover:bg-[#26170d] hover:text-[#fff0ca] cursor-pointer"
          >
            ‹
          </button>

          <div className="flex items-stretch divide-x divide-[#b98d44]/30">
            {ACTS.map((act) => {
              const isCurrent = act.id === scene;
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => handleSelectScene(act.id)}
                  className={`relative px-3.5 py-2 font-display text-[13.5px] tracking-[0.04em] whitespace-nowrap transition-colors cursor-pointer ${
                    isCurrent
                      ? "bg-[#28180d] font-semibold text-[#fae3b0]"
                      : "text-[#d9be8e]/85 hover:bg-[#21140b] hover:text-[#f8e4b6]"
                  }`}
                >
                  {/* Crimson silk bookmark notch marking the open Act */}
                  {isCurrent && (
                    <>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-[1px] left-1/2 h-[7px] w-4 -translate-x-1/2 bg-[#8a231c]"
                        style={{
                          clipPath:
                            "polygon(0 0, 100% 0, 100% 100%, 50% 62%, 0 100%)",
                        }}
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-2 bottom-0 h-[2px] bg-[#dfb058]"
                      />
                    </>
                  )}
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
            className="flex w-9 items-center justify-center border-l border-[#b98d44]/35 font-display text-[17px] text-[#d9b26a] transition-colors hover:bg-[#26170d] hover:text-[#fff0ca] cursor-pointer"
          >
            ›
          </button>
        </nav>
      )}

      {/* Right-Hand Bookbinder Letterpress Dialogue Salon */}
      {isBookOpen && activeCharacter && (
        <KirigamiChatPanel
          key={activeCharacter.id}
          encounter={activeCharacter}
          actCharacters={actCharacters}
          onSelectCharacter={handleSelectCharacter}
          onClose={handleCloseChat}
          onRibbonQuote={setRibbonQuote}
        />
      )}

      {/* Subtle tactile cotton-rag paper grain uniting 3D folio & 2D letterpress */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-40 opacity-[0.035] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E\")",
        }}
      />
    </main>
  );
}
