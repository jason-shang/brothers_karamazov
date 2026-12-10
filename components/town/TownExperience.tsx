"use client";

import Link from "next/link";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import { useCallback, useEffect, useRef, useState } from "react";
import ChatPanel from "./ChatPanel";
import { PEOPLE } from "./people";
import s from "./town.module.css";

const serif = Cormorant_Garamond({ subsets: ["latin", "cyrillic"], weight: ["300", "500", "600"], style: ["normal", "italic"], variable: "--font-serif" });
const sans = Manrope({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-sans" });

type Quality = "high" | "low";
type Zone = { name: string; sub: string };
type Town = {
  start(): void;
  lock(): void;
  setTalking(v: boolean): void;
  setQuality(q: Quality): void;
  redrawLabels(): void;
  dispose(): void;
};

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export default function TownExperience() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const joyRef = useRef<HTMLDivElement>(null);
  const townRef = useRef<Town | null>(null);
  const audioRef = useRef<{ ac: AudioContext; gain: GainNode } | null>(null);

  const [ready, setReady] = useState(false);
  const [noGL, setNoGL] = useState(false);
  const [touch, setTouch] = useState(false);
  const [started, setStarted] = useState(false);
  const [locked, setLocked] = useState(false);
  const [near, setNear] = useState<string | null>(null);
  const [zone, setZone] = useState<Zone | null>(null);
  const [zoneOn, setZoneOn] = useState(false);
  const [talkTo, setTalkTo] = useState<string | null>(null);
  const [quality, setQuality] = useState<Quality>("high");
  const [wind, setWind] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const isTouch = matchMedia("(pointer: coarse)").matches;
    if (!hasWebGL()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time capability check
      setNoGL(true);
      return;
    }
    setTouch(isTouch);
    const q: Quality = isTouch ? "low" : "high";
    setQuality(q);

    let disposed = false;
    let zoneTimer: ReturnType<typeof setTimeout> | undefined;
    import("./engine").then(({ createTown }) => {
      if (disposed) return;
      const town = createTown(canvas, {
        quality: q,
        touch: isTouch,
        serif: serif.style.fontFamily,
        joystick: joyRef.current,
        onNear: (id: string | null) => setNear(id),
        onZone: (z: Zone) => {
          setZone(z);
          setZoneOn(true);
          clearTimeout(zoneTimer);
          zoneTimer = setTimeout(() => setZoneOn(false), 3200);
        },
        onTalk: (id: string) => {
          townRef.current?.setTalking(true);
          setTalkTo(id);
        },
        onLock: (v: boolean) => setLocked(v),
      }) as Town;
      townRef.current = town;
      setReady(true);
      document.fonts?.ready.then(() => !disposed && town.redrawLabels());
    });

    return () => {
      disposed = true;
      clearTimeout(zoneTimer);
      townRef.current?.dispose();
      townRef.current = null;
      audioRef.current?.ac.close();
      audioRef.current = null;
    };
  }, []);

  const begin = () => {
    setStarted(true);
    townRef.current?.start();
  };

  const closeChat = useCallback(() => {
    setTalkTo(null);
    townRef.current?.setTalking(false);
  }, []);

  const toggleQuality = () => {
    const q: Quality = quality === "high" ? "low" : "high";
    setQuality(q);
    townRef.current?.setQuality(q);
  };

  const toggleWind = () => {
    try {
      if (!audioRef.current) {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ac = new AC();
        const len = ac.sampleRate * 4;
        const buf = ac.createBuffer(1, len, ac.sampleRate);
        const d = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < len; i++) {
          last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
          d[i] = last * 3.5;
        }
        const src = ac.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const lp = ac.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 420;
        const gain = ac.createGain();
        gain.gain.value = 0;
        src.connect(lp).connect(gain).connect(ac.destination);
        src.start();
        audioRef.current = { ac, gain };
      }
      const { ac, gain } = audioRef.current;
      const on = !wind;
      ac.resume();
      gain.gain.setTargetAtTime(on ? 0.5 : 0, ac.currentTime, 0.4);
      setWind(on);
    } catch {
      /* audio unavailable */
    }
  };

  const person = PEOPLE.find((p) => p.id === talkTo) ?? null;
  const nearPerson = PEOPLE.find((p) => p.id === near) ?? null;

  return (
    <div className={`${s.root} ${serif.variable} ${sans.variable}`}>
      <canvas ref={canvasRef} className={s.canvas} aria-label="A snowy night in Skotoprigonyevsk, walkable in first person" />

      {started && !talkTo && <div className={s.cross} />}
      {started && !talkTo && nearPerson && (
        <div className={s.prompt}>
          {touch ? "Tap" : locked ? "Click or press E" : "Press E"} to talk to <b>{nearPerson.label}</b>
        </div>
      )}
      <div className={`${s.zone} ${zoneOn ? s.zoneOn : ""}`} aria-live="polite">
        <b>{zone?.name}</b>
        <span>{zone?.sub}</span>
      </div>

      <Link href="/" className={s.mark} title="Back to the original site">
        <i />
        Skotoprigonyevsk
      </Link>
      <div className={s.tools}>
        <button className={s.chip} aria-pressed={wind} onClick={toggleWind}>
          Wind
        </button>
        <button className={s.chip} onClick={toggleQuality} disabled={!ready}>
          Quality: {quality}
        </button>
      </div>

      {started && !touch && !talkTo && (
        <div className={s.keys}>
          WASD or arrows to walk · Shift to hurry · Mouse to look · E to talk · Esc to release the mouse
        </div>
      )}
      <div ref={joyRef} className={s.joy} style={{ display: started && touch && !talkTo ? "block" : "none" }}>
        <i />
      </div>
      {started && !touch && !locked && !talkTo && (
        <button className={s.paused} onClick={() => townRef.current?.lock()}>
          Click to keep walking
        </button>
      )}

      {!started && (
        <div className={s.start}>
          <div className={s.ru}>Скотопригоньевск</div>
          <h1>Skotoprigonyevsk</h1>
          <p>
            A snowy night in the town of <i>The Brothers Karamazov</i>. Walk the streets, find the Karamazovs and the people
            around them, and talk with them in their own words.
          </p>
          {noGL ? (
            <p className={s.warn}>This browser doesn’t support WebGL, so the town can’t be drawn here.</p>
          ) : (
            <button className={s.go} onClick={begin} disabled={!ready}>
              {ready ? "Enter the town" : "Building the town…"}
            </button>
          )}
          <div className={s.legend}>
            {touch ? (
              <span>Drag to look · joystick to walk · tap a person to talk</span>
            ) : (
              <>
                <span>
                  <kbd>W A S D</kbd> walk
                </span>
                <span>
                  <kbd>Mouse</kbd> look
                </span>
                <span>
                  <kbd>E</kbd> talk
                </span>
                <span>
                  <kbd>Esc</kbd> release mouse
                </span>
              </>
            )}
          </div>
        </div>
      )}

      <aside className={`${s.chat} ${person ? s.chatOpen : ""}`} aria-label="Conversation" aria-hidden={!person}>
        {person && (
          <ChatPanel key={person.id} person={person} onClose={closeChat} />
        )}
      </aside>
    </div>
  );
}
