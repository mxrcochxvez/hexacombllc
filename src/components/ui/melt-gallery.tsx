"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import type { createMeltGallery } from "@/lib/melt-gallery-scene";

type Scene = NonNullable<Awaited<ReturnType<typeof createMeltGallery>>>;

/** Drifting picture rows behind `children`. The copy is server-rendered and
 * readable immediately; the pictures fade in once their code has loaded. */
export default function MeltGallery({
  images,
  children,
}: {
  images: string[];
  children: ReactNode;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene | null>(null);
  const stopped = useRef(false);
  const [ready, setReady] = useState(false);
  const [moving, setMoving] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const stage = canvas.current;
    const text = copy.current;
    if (!stage || !text) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    let cancelled = false;
    let visible = true;

    const sync = () => {
      const still = reduced.matches || Boolean(connection?.saveData);
      setMoving(!still && scene.current !== null);
      if (visible && !still && !document.hidden && !stopped.current) scene.current?.play();
      else scene.current?.pause();
    };
    const viewport = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    import("@/lib/melt-gallery-scene")
      .then((module) => (cancelled ? null : module.createMeltGallery(stage, text, images)))
      .then((created) => {
        if (!created) return;
        if (cancelled) {
          created.destroy();
          return;
        }
        scene.current = created;
        setReady(true);
        viewport.observe(stage);
        sync();
      })
      .catch(() => {}); // Decoration only: the copy and backdrop remain.
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    return () => {
      cancelled = true;
      viewport.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
      scene.current?.destroy();
      scene.current = null;
    };
  }, [images]);

  function toggle() {
    const next = !paused;
    stopped.current = next;
    setPaused(next);
    if (next) scene.current?.pause();
    else scene.current?.play();
  }

  return (
    <>
      <div className="melt-gallery">
        <canvas ref={canvas} aria-hidden="true" data-ready={ready} />
      </div>
      <div ref={copy} className="melt-hero-copy">
        {children}
      </div>
      {moving && (
        <button type="button" className="melt-hero-toggle" onClick={toggle}>
          {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
          <span className="sr-only">{paused ? "Play" : "Pause"} project pictures</span>
        </button>
      )}
    </>
  );
}
