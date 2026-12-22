"use client";

import { useEffect, useRef, useState } from "react";
import { MousePointerClick } from "lucide-react";
import { observeNearby } from "@/lib/deferred-media";
import type { createSearchCrowd, SearchStory } from "@/lib/search-crowd-scene";

type Scene = NonNullable<ReturnType<typeof createSearchCrowd>>;

/** Decorative stage with a fixed height, so filling it never shifts the page.
 * The scene's code and artwork are only requested once the stage is nearby. */
export default function SearchCrowdStage({ stories }: { stories: SearchStory[] }) {
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene | null>(null);
  const pausedByVisitor = useRef(false);
  const visible = useRef(false);
  const [paused, setPaused] = useState(false);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    const root = stage.current;
    if (!root) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    let create: typeof createSearchCrowd | null = null;
    let cancelled = false;

    const sync = () => {
      if (visible.current && !document.hidden && !pausedByVisitor.current) scene.current?.play();
      else scene.current?.pause();
    };
    const build = () => {
      if (!create) return;
      scene.current?.destroy();
      const still = reduced.matches || Boolean(connection?.saveData);
      scene.current = create(root, stories, { still });
      setMoving(!still && scene.current !== null);
      sync();
    };
    const stopWaiting = observeNearby(root, () => {
      import("@/lib/search-crowd-scene")
        .then((module) => {
          if (cancelled) return;
          create = module.createSearchCrowd;
          build();
        })
        .catch(() => {}); // Decoration only: the section's copy stands on its own.
    });
    const viewport = new IntersectionObserver(([entry]) => {
      visible.current = entry.isIntersecting;
      sync();
    });
    viewport.observe(root);
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", build);
    return () => {
      cancelled = true;
      stopWaiting();
      viewport.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", build);
      scene.current?.destroy();
      scene.current = null;
    };
  }, [stories]);

  function toggle() {
    const next = !paused;
    pausedByVisitor.current = next;
    setPaused(next);
    if (next) scene.current?.pause();
    else scene.current?.play();
  }

  return (
    <div className="search-crowd-frame">
      <div ref={stage} className="search-crowd-stage" aria-hidden="true">
        <div className="search-crowd-people" />
        <canvas />
        <div className="search-crowd-beacon">
          <MousePointerClick size={26} strokeWidth={1.75} />
        </div>
        <div className="search-crowd-answer">
          <span>Your website</span>
          <span className="search-crowd-answer-text" />
        </div>
      </div>
      {moving && (
        <button type="button" className="search-crowd-toggle" onClick={toggle}>
          {paused ? "Play animation" : "Pause animation"}
        </button>
      )}
    </div>
  );
}
