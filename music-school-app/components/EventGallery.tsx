"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { EventPhoto } from "@/lib/events";

/** Photo grid for an event page. Tapping a photo opens it full screen. */
export default function EventGallery({ photos, title }: { photos: EventPhoto[]; title: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const photo = open === null ? null : photos[open];

  function show(i: number) {
    setOpen(i);
    dialog.current?.showModal();
  }

  function step(by: number) {
    setOpen((i) => (i === null ? i : (i + by + photos.length) % photos.length));
  }

  return (
    <section aria-labelledby="event-photos" className="mt-16">
      <h2 id="event-photos" className="font-heading font-bold text-3xl text-foreground mb-6">
        Photos
      </h2>
      <div className="columns-2 lg:columns-3 gap-3 sm:gap-4">
        {photos.map((p, i) => (
          <button
            key={p.src}
            type="button"
            onClick={() => show(i)}
            aria-label={`Open photo: ${p.alt}`}
            className="group mb-3 sm:mb-4 block w-full break-inside-avoid overflow-hidden rounded-2xl border border-border/50 cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Image
              quality={90}
              src={p.src}
              alt={p.alt}
              width={p.width}
              height={p.height}
              sizes="(max-width: 1024px) 50vw, 370px"
              className="h-auto w-full transition-transform duration-500 group-hover:scale-[1.03]"
            />
          </button>
        ))}
      </div>

      <dialog
        ref={dialog}
        aria-label={`${title} photos`}
        onClose={() => setOpen(null)}
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-black/90 text-white backdrop:bg-transparent"
      >
        {photo && open !== null && (
          <div className="pointer-events-none relative h-full w-full">
            <Image
              key={photo.src}
              quality={90}
              src={photo.src}
              alt={photo.alt}
              fill
              sizes="100vw"
              className="object-contain p-4 pb-20 sm:px-20"
            />
            <button type="button" aria-label="Close" onClick={() => dialog.current?.close()} className={`${control} top-4 right-4`}>
              <X className="h-5 w-5" />
            </button>
            <button type="button" aria-label="Previous photo" onClick={() => step(-1)} className={`${control} bottom-5 left-4 sm:bottom-1/2`}>
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" aria-label="Next photo" onClick={() => step(1)} className={`${control} bottom-5 right-4 sm:bottom-1/2`}>
              <ChevronRight className="h-5 w-5" />
            </button>
            <p aria-live="polite" className="absolute inset-x-0 bottom-7 text-center text-sm">
              {open + 1} of {photos.length}
            </p>
          </div>
        )}
      </dialog>
    </section>
  );
}

const control =
  "pointer-events-auto absolute flex h-11 w-11 items-center justify-center rounded-full bg-black/60 hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-white";
