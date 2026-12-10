"use client";

import React from "react";
import Image from "next/image";
import { Check, Compass, MapPin, X } from "lucide-react";
import { ACTS, ALL_ENCOUNTERS, type SceneId } from "@/lib/storyData";
import { cn } from "@/lib/utils";

interface StoryOrderModalProps {
  open: boolean;
  activeScene: SceneId;
  selectedEncounterId: string | null;
  visitedIds: string[];
  onClose: () => void;
  onJumpToEncounter: (scene: SceneId, encounterId: string) => void;
}

export default function StoryOrderModal({
  open,
  activeScene,
  selectedEncounterId,
  visitedIds,
  onClose,
  onJumpToEncounter,
}: StoryOrderModalProps) {
  if (!open) return null;

  const visitedSet = new Set(visitedIds);
  const visitedCount = ALL_ENCOUNTERS.filter((e) => visitedSet.has(e.id)).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Chronological Story Order"
    >
      <div
        className="fixed inset-0 bg-[#080504]/75 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative z-10 flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#d4af68]/35 bg-[#150d09]/95 shadow-[0_24px_80px_rgba(0,0,0,0.8)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#d4af68]/20 bg-[#1b110c]/85 px-6 py-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[#d4af68]">
              <Compass className="h-3.5 w-3.5" />
              <span>Chronological Playbill</span>
            </div>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#fbf6eb]">
              Story Order of Skotoprigonyevsk
            </h2>
            <p className="mt-1 font-serif text-sm text-[#c8b698]">
              Follow the four acts in Dostoevsky&apos;s narrative sequence.{" "}
              <span className="text-[#ebd094]">
                {visitedCount} of {ALL_ENCOUNTERS.length} encounters visited.
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close story order"
            className="rounded-md p-1.5 text-[#c8b698] hover:bg-[#d4af68]/15 hover:text-[#fbf6eb] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Chronological Acts & Encounters */}
        <div className="parchment-scroll flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {ACTS.map((act) => (
            <section key={act.id} className="space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#d4af68]/18 pb-1.5">
                <h3 className="font-display text-xl font-semibold text-[#ebd094]">
                  Act {act.roman} — {act.fullTitle}
                  {activeScene === act.id && (
                    <span className="ml-2 align-middle rounded-full border border-[#d4af68]/40 bg-[#d4af68]/15 px-2 py-0.5 font-sans text-[10px] uppercase tracking-wider text-[#f4dc9e]">
                      Open Page
                    </span>
                  )}
                </h3>
                <span className="font-serif italic text-xs text-[#b8a484]">
                  {act.timePeriod}
                </span>
              </div>

              <div className="space-y-2">
                {act.encounters.map((enc) => {
                  const isVisited = visitedSet.has(enc.id);
                  const isCurrent = selectedEncounterId === enc.id;
                  return (
                    <button
                      key={enc.id}
                      type="button"
                      onClick={() => {
                        onJumpToEncounter(act.id, enc.id);
                        onClose();
                      }}
                      className={cn(
                        "w-full flex items-center gap-3.5 rounded-lg border px-3.5 py-2.5 text-left transition-all",
                        isCurrent
                          ? "border-[#d4af68]/75 bg-[#2a1a12]"
                          : "border-[#d4af68]/18 bg-[#1a100b]/75 hover:border-[#d4af68]/50 hover:bg-[#24160f]"
                      )}
                    >
                      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border border-[#d4af68]/45">
                        <Image
                          src={enc.avatarUrl}
                          alt={enc.displayName}
                          fill
                          sizes="44px"
                          className="object-cover sepia-[0.2]"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-lg font-semibold text-[#fbf6eb]">
                            {enc.order}. {enc.displayName}
                          </span>
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10px] tracking-wide border",
                              enc.isRoleplay
                                ? "border-[#d9895b]/45 bg-[#6b221e]/45 text-[#f7d8b5]"
                                : "border-[#d4af68]/30 bg-[#d4af68]/10 text-[#e6cf9b]"
                            )}
                          >
                            {enc.roleBadge}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1 text-xs font-serif text-[#c8b698]">
                          <MapPin className="h-3 w-3 text-[#d4af68]/75 shrink-0" />
                          <span className="truncate">
                            {enc.landmark} · {enc.sublocation}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-1 text-xs text-[#a89578]">
                          {enc.contextSummary}
                        </p>
                      </div>

                      <div
                        className={cn(
                          "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs",
                          isVisited
                            ? "border-[#d4af68] bg-[#d4af68]/20 text-[#ebd094]"
                            : "border-[#d4af68]/25 text-transparent"
                        )}
                        title={isVisited ? "Spoken with" : "Not yet visited"}
                      >
                        <Check className="h-3.5 w-3.5" />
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
  );
}
