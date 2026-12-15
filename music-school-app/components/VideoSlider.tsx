"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronLeft, ChevronRight, Volume2, VolumeX } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const videos = [
  { src: "/video-1.mp4", poster: "/video-1-poster.jpg", type: "video/mp4" },
  { src: "/video-2.mp4", poster: "/video-2-poster.jpg", type: "video/mp4" },
  { src: "/video-3.mp4", poster: "/video-3-poster.jpg", type: "video/mp4" },
];

/**
 * "See Us in Action" videos. They start playing (muted, inline so iPhones
 * don't go full screen) once the player scrolls into view, pause when it
 * leaves, and move on to the next video when one ends. Visitors can unmute
 * with the speaker button or use the video's own controls.
 */
export default function VideoSlider() {
  const [current, setCurrent] = useState(0);
  const [muted, setMuted] = useState(true);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [inView, setInView] = useState(false);
  const inViewRef = useRef(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const go = (next: number, dir: 1 | -1) => {
    setDirection(dir);
    setCurrent(next);
  };

  const prev = () => go((current - 1 + videos.length) % videos.length, -1);
  const next = () => go((current + 1) % videos.length, 1);

  // Watch whether at least half the player is on screen.
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
        inViewRef.current = entry.isIntersecting;
        setInView(entry.isIntersecting);
      }, { threshold: 0.5 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Play while in view, pause when scrolled away. Runs again for each new video.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (inView) {
      v.play().catch(() => {
        /* Browser refused autoplay (e.g. low-power mode); the controls still work. */
      });
    } else {
      v.pause();
    }
  }, [inView, current]);

  // React doesn't reliably set the muted attribute, which iOS needs for autoplay.
  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
  }, [muted, current]);

  const variants = {
    enter: (d: number) => ({ x: d * 80, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => ({ x: d * -80, opacity: 0 }),
  };

  return (
    <div className="max-w-4xl mx-auto px-4">
      {/* Header */}
      <div className="text-center mb-10">
        <h2 className="font-heading font-bold text-4xl lg:text-5xl text-foreground mb-4">
          See Us in Action
        </h2>
        <p className="text-muted-foreground max-w-xl mx-auto">
          Real moments from our students, performances, and events — straight from the Gnosis stage.
        </p>
      </div>

      {/* Slider */}
      <div className="relative">
        {/* Video frame */}
        <div ref={frameRef} className="relative rounded-2xl overflow-hidden bg-black aspect-video border border-border shadow-2xl">
          <AnimatePresence custom={direction} mode="wait">
            <motion.div
              key={current}
              custom={direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.35, ease: "easeInOut" }}
              className="absolute inset-0"
            >
              <video
                ref={(el) => {
                  videoRef.current = el;
                  if (el) el.muted = muted;
                }}
                // The next video mounts after the slide animation, so start it here.
                onLoadedData={(e) => {
                  if (inViewRef.current) e.currentTarget.play().catch(() => {});
                }}
                src={videos[current].src}
                poster={videos[current].poster}
                preload="metadata"
                muted={muted}
                playsInline
                controls
                onEnded={next}
                className="w-full h-full object-contain"
              />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Prev / Next arrows */}
        <button
          onClick={prev}
          aria-label="Previous video"
          className="absolute left-2 sm:left-0 sm:-translate-x-1/2 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-background/90 sm:bg-background border border-border shadow-lg flex items-center justify-center text-foreground hover:text-primary hover:border-primary/50 transition-colors z-10"
        >
          <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
        <button
          onClick={next}
          aria-label="Next video"
          className="absolute right-2 sm:right-0 sm:translate-x-1/2 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-background/90 sm:bg-background border border-border shadow-lg flex items-center justify-center text-foreground hover:text-primary hover:border-primary/50 transition-colors z-10"
        >
          <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
      </div>

      {/* Dots + mute toggle */}
      <div className="flex items-center justify-center gap-6 mt-6">
        <div className="flex items-center gap-1">
          {videos.map((_, i) => (
            <button
              key={i}
              onClick={() => go(i, i > current ? 1 : -1)}
              aria-label={`Go to video ${i + 1}`}
              className="p-2 flex items-center justify-center"
            >
              <span className={`rounded-full transition-all duration-200 block ${
                i === current
                  ? "w-6 h-2 bg-primary"
                  : "w-2 h-2 bg-border hover:bg-primary/50"
              }`} />
            </button>
          ))}
        </div>

        <button
          onClick={() => setMuted((m) => !m)}
          aria-label={muted ? "Unmute video" : "Mute video"}
          className="p-1.5 rounded-full text-muted-foreground hover:text-primary transition-colors"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Counter */}
      <p className="text-center text-xs text-muted-foreground mt-3">
        {current + 1} / {videos.length}
      </p>
    </div>
  );
}
