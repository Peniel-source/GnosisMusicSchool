"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { createPortal } from "react-dom";
import { playNote } from "@/lib/sound";
import { calm, createDirector, STOPS, type Director } from "./director";

/** Wraps the studio's cards and plays the first-visit opening and the tour over them. */

export interface OpeningHandle {
  build: () => void;
  tour: () => void;
}

type Phase = "off" | "build" | "wave" | "invite" | "tour";

export default function Opening({
  ref,
  name,
  auto,
  onSeen,
  children,
}: {
  ref: Ref<OpeningHandle>;
  name: string;
  /** Play as soon as the page is up. */
  auto: boolean;
  onSeen: () => void;
  children: React.ReactNode;
}) {
  const [phase, setPhase] = useState<Phase>("off");
  const [stop, setStop] = useState(0);
  const [caption, setCaption] = useState("");
  const room = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const director = useRef<Director>(null);

  function invite() {
    director.current?.settle();
    onSeen();
    setPhase("invite");
  }

  async function build() {
    window.scrollTo({ top: 0, behavior: "instant" });
    if (calm()) return invite();
    setCaption("Building your studio");
    setPhase("build");
    if (await director.current?.build({ caption: setCaption, wave: () => setPhase("wave") })) invite();
  }

  function tour() {
    director.current?.settle();
    window.scrollTo({ top: 0, behavior: "instant" });
    setStop(0);
    setPhase("tour");
  }

  function close() {
    director.current?.settle(900);
    setPhase("off");
  }

  useImperativeHandle(ref, () => ({ build, tour }));

  useEffect(() => {
    const made = createDirector(room.current!, layer.current!);
    director.current = made;
    // A moment's grace, so a page that is thrown away at once never starts.
    const timer = auto ? setTimeout(build, 60) : undefined;
    return () => {
      clearTimeout(timer);
      made.settle();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the studio appears
  }, []);

  // The tour's camera follows the current stop.
  useEffect(() => {
    if (phase !== "tour") return;
    director.current?.light(stop);
    director.current?.visit(stop, 1150);
    playNote(STOPS[stop].note);
    const refit = () => director.current?.visit(stop, 0);
    window.addEventListener("resize", refit);
    return () => window.removeEventListener("resize", refit);
  }, [phase, stop]);

  // While anything is playing the page holds still and the keyboard drives the show.
  const showing = phase !== "off";
  useEffect(() => {
    if (!showing) return;
    const root = document.documentElement;
    const { overflow } = root.style;
    root.style.overflow = "hidden";
    root.style.scrollbarGutter = "stable";
    return () => {
      root.style.overflow = overflow;
      root.style.scrollbarGutter = "";
    };
  }, [showing]);
  useEffect(() => {
    if (showing) panel.current?.focus({ preventScroll: true });
  }, [showing, phase]);

  const last = stop === STOPS.length - 1;
  const forward = () => (last ? close() : setStop(stop + 1));
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") return phase === "build" || phase === "wave" ? invite() : close();
    if (phase !== "tour") return;
    if (e.key === "ArrowRight") forward();
    if (e.key === "ArrowLeft" && stop) setStop(stop - 1);
  };

  return (
    <>
      <div ref={room} data-phase={auto ? "waiting" : "ready"} data-show={showing || undefined} inert={showing} className="studio relative grid grid-cols-1 gap-5 lg:grid-cols-12">
        {children}
        <div ref={layer} aria-hidden className="pointer-events-none absolute inset-0 z-10" />
      </div>
      {showing &&
        createPortal(
          <>
            <div className="studio-curtain" data-thin={phase === "invite" || undefined} />
            <div ref={panel} role="dialog" aria-modal aria-label={phase === "tour" ? "Tour of your studio" : "Opening your studio"} tabIndex={-1} onKeyDown={onKey} className="stage fixed inset-0 z-[70] flex flex-col justify-end bg-transparent! outline-none">
              {phase === "invite" ? (
                <div className="grid h-full place-items-center px-4 text-center">
                  <div className="studio-words">
                    <p className="text-[clamp(2.6rem,8vw,6rem)] leading-[0.95] font-semibold tracking-[-0.035em] text-balance">It&apos;s all yours, {name}</p>
                    <div className="mt-9 flex flex-wrap justify-center gap-3">
                      <button type="button" onClick={tour} className="rounded-full bg-brass px-8 py-4 text-lg font-semibold text-brass-foreground transition-colors hover:bg-brass-light">Show me around</button>
                      <button type="button" onClick={close} className="rounded-full border border-foreground/40 px-8 py-4 text-lg font-semibold transition-colors hover:border-foreground">I&apos;ll explore on my own</button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="studio-foot px-5 pt-16 pb-7 sm:px-10">
                  {phase === "tour" ? (
                    <div className="mx-auto flex max-w-5xl flex-wrap items-end justify-between gap-x-12 gap-y-5">
                      <div key={stop} className="studio-words max-w-xl" aria-live="polite">
                        <p className="text-3xl font-semibold tracking-tight sm:text-4xl">{STOPS[stop].title}</p>
                        <p className="mt-2 leading-relaxed text-foreground/85 sm:text-lg">{STOPS[stop].text}</p>
                      </div>
                      <div className="flex w-full items-center gap-5 sm:w-auto">
                        <button type="button" onClick={forward} className="rounded-full bg-brass px-7 py-3 font-semibold text-brass-foreground transition-colors hover:bg-brass-light">{last ? "Start playing" : "Next"}</button>
                        {stop > 0 && <button type="button" onClick={() => setStop(stop - 1)} className="font-medium text-foreground/80 hover:text-foreground">Back</button>}
                        {!last && <button type="button" onClick={close} className="font-medium text-foreground/80 hover:text-foreground">Skip the tour</button>}
                        <span className="ml-auto text-sm text-foreground/70 tabular-nums">{stop + 1} of {STOPS.length}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="mx-auto flex max-w-5xl items-center justify-between gap-6">
                      <p key={caption} role="status" className="studio-words text-2xl font-semibold tracking-tight sm:text-3xl">{caption}</p>
                      <button type="button" onClick={invite} className="shrink-0 font-medium text-foreground/80 hover:text-foreground">Skip</button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>,
          document.body
        )}
    </>
  );
}
