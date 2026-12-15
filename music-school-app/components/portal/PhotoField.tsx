"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Loader2, Upload } from "lucide-react";
import { createBrowserSupabase } from "@/lib/portal/supabase-browser";
import { ghostButtonClass } from "./ui";

const MAX_SIDE = 1600;

/** Shrinks a photo in the browser to a JPEG of at most 1600px a side. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not read that photo."))), "image/jpeg", 0.85),
  );
}

/**
 * Photo picker for the instructor form. Uploads straight to Supabase Storage
 * (bucket instructor-photos) and keeps the public URL in a hidden input.
 * With positionName set, tapping the photo sets the focus point used when
 * the photo is cropped on the website.
 */
export default function PhotoField({
  slug,
  name,
  label,
  hint,
  defaultValue,
  positionName,
  defaultPosition = "50% 25%",
  allowEmpty = false,
}: {
  slug: string;
  name: string;
  label: string;
  hint?: string;
  defaultValue: string;
  positionName?: string;
  defaultPosition?: string;
  allowEmpty?: boolean;
}) {
  const [url, setUrl] = useState(defaultValue);
  const [pos, setPos] = useState(defaultPosition);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      const blob = await shrink(file);
      const supabase = createBrowserSupabase();
      const path = `${slug}/${name}-${Date.now()}.jpg`;
      const { error } = await supabase.storage
        .from("instructor-photos")
        .upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
      if (error) throw error;
      setUrl(supabase.storage.from("instructor-photos").getPublicUrl(path).data.publicUrl);
      setPos("50% 25%");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed. Try again.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  function pickFocus(e: React.MouseEvent<HTMLButtonElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - box.left) / box.width) * 100);
    const y = Math.round(((e.clientY - box.top) / box.height) * 100);
    setPos(`${x}% ${y}%`);
  }

  const [px, py] = pos.split(" ");

  return (
    <div>
      <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">{label}</span>
      <input type="hidden" name={name} value={url} />
      {positionName && <input type="hidden" name={positionName} value={pos} />}

      <div className="flex flex-wrap items-start gap-4">
        {url ? (
          positionName ? (
            <>
              <button
                type="button"
                onClick={pickFocus}
                className="relative w-44 overflow-hidden rounded-xl border border-border cursor-crosshair"
                title="Tap the face to set the focus point"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="block w-full h-auto" />
                <span
                  className="pointer-events-none absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_2px_rgba(0,0,0,0.5)]"
                  style={{ left: px, top: py }}
                />
              </button>
              <div className="relative h-40 w-32 overflow-hidden rounded-xl border border-border" title="How it is cropped on the website">
                <Image src={url} alt="" fill sizes="128px" className="object-cover" style={{ objectPosition: pos }} unoptimized />
              </div>
            </>
          ) : (
            <div className="relative h-40 w-32 overflow-hidden rounded-xl border border-border">
              <Image src={url} alt="" fill sizes="128px" className="object-cover object-top" unoptimized />
            </div>
          )
        ) : (
          <div className="flex h-40 w-32 items-center justify-center rounded-xl border border-dashed border-border text-xs text-muted-foreground text-center px-2">
            {allowEmpty ? "Uses the portrait" : "No photo yet"}
          </div>
        )}

        <div className="flex flex-col gap-2">
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className={ghostButtonClass}>
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            {url ? "Replace photo" : "Upload photo"}
          </button>
          {allowEmpty && url && (
            <button type="button" onClick={() => setUrl("")} className={ghostButtonClass}>
              Use the portrait instead
            </button>
          )}
        </div>
      </div>
      {positionName && url && <p className="text-xs text-muted-foreground mt-2">Tap the face in the left photo to set where the crop centres. The right box shows the result.</p>}
      {hint && <p className="text-xs text-muted-foreground mt-1">{hint}</p>}
      {error && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{error}</p>}
    </div>
  );
}
