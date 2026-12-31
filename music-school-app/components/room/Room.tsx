"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Lightbulb, Volume2, VolumeX } from "lucide-react";
import { EVENT, hall, studioPhotos } from "@/lib/room/photos";
import { BEAT, INSTRUMENTS, PHRASES, setMuted, sound, type InstrumentId } from "@/lib/room/synth";
import { cn } from "@/lib/utils";
import type { Place, World } from "./world";

const glass = "rounded-full bg-[#06282c]/80 text-[#eaf7f6] ring-1 ring-white/15 transition-colors hover:bg-[#0d3c41] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#45ddcd]";
const press = "inline-flex items-center gap-2 rounded-full bg-brass px-5 py-2.5 text-sm font-semibold text-brass-foreground transition-colors hover:bg-brass-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#45ddcd]";

/** The studio you can play and the gallery behind it: one 3D world, two addresses. */
export default function Room({ start }: { start: "studio" | "gallery" }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const tip = useRef<HTMLParagraphElement>(null);
  const world = useRef<World | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "flat">("loading");
  const [place, setPlace] = useState<Place>({ at: start });
  const [playing, setPlaying] = useState<InstrumentId[]>([]);
  const [show, setShow] = useState(false);
  const [quiet, setQuiet] = useState(false);

  useEffect(() => {
    let gone = false;
    const el = canvas.current!;
    import("./world")
      .then(({ createWorld }) => {
        if (gone) return;
        world.current = createWorld(el, { at: start }, {
          onPlace: setPlace,
          onReady: () => setState("ready"),
          onLights: setShow,
          onPlay: (id, on) => setPlaying((p) => [...p.filter((x) => x !== id), ...(on ? [id] : [])]),
          onHover: (name, x, y) => {
            if (!tip.current) return;
            tip.current.style.opacity = name ? "1" : "0";
            if (!name) return;
            tip.current.textContent = name;
            tip.current.style.transform = `translate(${x}px, ${y}px) translate(-50%, calc(-100% - 18px))`;
          },
        });
      })
      // No 3D on this device: the sounds and the pictures still work.
      .catch(() => !gone && setState("flat"));
    return () => {
      gone = true;
      world.current?.dispose();
      world.current = null;
    };
  }, [start]);

  useEffect(() => () => setMuted(false), []);

  const photo = place.at === "photo" ? place.id : null;
  const inHall = place.at === "gallery" || hall.some((p) => p.id === photo);
  const set = hall.some((p) => p.id === photo) ? hall : studioPhotos;
  const index = set.findIndex((p) => p.id === photo);

  // Each room keeps its own address, without loading a new page.
  useEffect(() => {
    if (state !== "ready") return;
    const path = inHall ? "/gallery" : "/studio";
    if (location.pathname !== path) history.replaceState(null, "", path);
  }, [inHall, state]);

  const back = useCallback(() => world.current?.go(place.at === "photo" && inHall ? { at: "gallery" } : { at: "studio" }), [place, inHall]);
  const step = useCallback((by: number) => world.current?.go({ at: "photo", id: set[(index + by + set.length) % set.length].id }), [set, index]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest?.("input, textarea")) return;
      if (e.key === "Escape" && place.at !== "studio") return back();
      if (photo) {
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      } else if (place.at === "gallery") {
        if (e.key === "ArrowUp" || e.key === "ArrowRight") world.current?.walk(0.07);
        if (e.key === "ArrowDown" || e.key === "ArrowLeft") world.current?.walk(-0.07);
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [place, photo, back, step]);

  function choose(id: InstrumentId) {
    world.current?.play(id);
    world.current?.go({ at: "instrument", id });
  }

  if (state === "flat") return <Flat start={start} />;

  const instrument = place.at === "instrument" ? INSTRUMENTS.find((i) => i.id === place.id) : undefined;
  const current = photo ? set[index] : undefined;
  const [title, hint] = instrument
    ? [instrument.name, { piano: "Press any key.", drums: "Hit any drum or cymbal.", electric: "Pluck a string. Higher up the neck plays higher.", bass: "Pluck a string. Higher up the neck plays higher.", acoustic: "Pluck a string. Higher up the neck plays higher.", sax: "Click it to hear it again.", trumpet: "Click it to hear it again.", mic: "Click it to hear it again." }[instrument.id]]
    : place.at === "gallery" ? ["The gallery", `Our students at the ${EVENT}. Scroll or drag to walk, and pick a picture to look closer.`]
    : ["The studio", "Pick any instrument to hear it. Drag to look around."];

  return (
    <section data-stage className="stage relative h-svh min-h-[30rem] overflow-hidden bg-[#04171a] select-none" aria-label="Interactive music studio">
      <canvas ref={canvas} className={cn("absolute inset-0 h-full w-full touch-none transition-opacity duration-1000", state === "ready" ? "opacity-100" : "opacity-0")} aria-hidden />
      <p ref={tip} aria-hidden className="pointer-events-none absolute top-0 left-0 rounded-full bg-[#eaf7f6] px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap text-[#0a2a2e] opacity-0 transition-opacity duration-150" />

      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-linear-to-b from-[#04171a]/80 to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-linear-to-t from-[#04171a]/85 to-transparent" />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto flex max-w-[96rem] flex-col gap-4 px-4 pb-5 sm:px-6 lg:px-8 lg:pb-7 [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div className="max-w-xl [text-shadow:0_1px_12px_#04171a]" aria-live="polite">
            {current ? (
              <>
                <p className="text-lg leading-snug font-semibold text-balance text-foreground sm:text-xl">{current.alt}</p>
                <p className="mt-1.5 text-sm text-foreground/80">{EVENT}, {index + 1} of {set.length}</p>
              </>
            ) : (
              <>
                <h1 className="font-heading text-3xl leading-none font-semibold tracking-[-0.03em] text-foreground sm:text-5xl">{title}</h1>
                <p className="mt-2.5 text-[0.95rem] leading-snug text-foreground/85 sm:text-base">{state === "loading" ? "Setting up the room" : hint}</p>
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {current && (
              <>
                <button type="button" onClick={() => step(-1)} aria-label="Previous picture" className={cn(glass, "p-3")}><ArrowLeft className="h-5 w-5" /></button>
                <button type="button" onClick={() => step(1)} aria-label="Next picture" className={cn(glass, "p-3")}><ArrowRight className="h-5 w-5" /></button>
              </>
            )}
            {!inHall && !current && (
              <button type="button" aria-pressed={show} aria-label="Show lights" title="Show lights" onClick={() => world.current?.setShow(!show)} className={cn(glass, "p-3", show && "text-brass")}><Lightbulb className="h-5 w-5" /></button>
            )}
            {!inHall && !current && (
              <button type="button" aria-pressed={quiet} aria-label="Mute" title="Mute" onClick={() => { setMuted(!quiet); setQuiet(!quiet); }} className={cn(glass, "p-3")}>{quiet ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}</button>
            )}
            {(instrument || current) && <button type="button" onClick={back} className={cn(glass, "px-5 py-2.5 text-sm font-semibold")}>{current ? "Step back" : "Back to the room"}</button>}
            {instrument && <Link href={`/roadmap/${instrument.slug}`} className={press}>Learn it</Link>}
            {place.at === "studio" && <button type="button" onClick={() => world.current?.go({ at: "gallery" })} className={press}>Walk into the gallery</button>}
            {place.at === "gallery" && <button type="button" onClick={() => world.current?.go({ at: "studio" })} className={press}>Back to the studio</button>}
          </div>
        </div>

        {!inHall && !current && (
          <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
            {INSTRUMENTS.map(({ id, name }) => (
              <li key={id} className="shrink-0">
                <button
                  type="button"
                  disabled={state !== "ready"}
                  aria-pressed={place.at === "instrument" && place.id === id}
                  onClick={() => choose(id)}
                  className={cn(glass, "px-4 py-2 text-sm font-medium", playing.includes(id) && "bg-[#45ddcd] text-[#062022] hover:bg-[#45ddcd]")}
                >
                  {name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/** The same two rooms as an ordinary page, for devices without 3D. */
function Flat({ start }: { start: "studio" | "gallery" }) {
  const play = (id: InstrumentId) => PHRASES[id].forEach((h) => sound(id, h.note, h.at * BEAT, h.len * BEAT, h.vel));
  const studio = (
    <section key="studio">
      <h2 className="text-3xl font-semibold tracking-tight">Hear the instruments</h2>
      <div className="mt-6 flex flex-wrap gap-3">
        {INSTRUMENTS.map((i) => <button key={i.id} type="button" onClick={() => play(i.id)} className={press}>{i.name}</button>)}
      </div>
    </section>
  );
  const gallery = (
    <section key="gallery">
      <h2 className="text-3xl font-semibold tracking-tight">{EVENT}</h2>
      <div className="mt-6 columns-1 gap-5 sm:columns-2 lg:columns-3">
        {hall.map((p) => <Image key={p.id} src={`/gallery/${p.id}-s.webp`} alt={p.alt} width={800} height={Math.round(800 / p.ratio)} className="mb-5 w-full rounded-xl" />)}
      </div>
    </section>
  );
  return (
    <div data-stage className="stage min-h-svh bg-background text-foreground">
      <div className="mx-auto max-w-7xl space-y-16 px-4 pt-32 pb-24 sm:px-6 lg:px-8">
        <h1 className="font-heading text-5xl font-semibold tracking-[-0.035em]">{start === "studio" ? "The studio" : "The gallery"}</h1>
        {start === "studio" ? [studio, gallery] : [gallery, studio]}
      </div>
    </div>
  );
}
