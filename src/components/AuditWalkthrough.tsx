"use client";

import { useEffect, useRef, useState } from "react";
import { MousePointer2 } from "lucide-react";

export default function AuditWalkthrough({
  snapshot,
  host,
  onFinish,
  finished,
}: {
  snapshot: string | null;
  host: string;
  onFinish: () => void;
  finished: boolean;
}) {
  const figure = useRef<HTMLElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [caption, setCaption] = useState("Opening the page snapshot");
  const [cursor, setCursor] = useState<{
    x: number;
    y: number;
    tap: boolean;
  } | null>(null);
  useEffect(() => {
    if (finished) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (
      figure.current &&
      figure.current.getBoundingClientRect().top > window.innerHeight * 0.45
    ) {
      figure.current.scrollIntoView({
        block: "center",
        behavior: reduced ? "instant" : "smooth",
      });
    }
    function inspect(selector: string, label: string, tap: boolean) {
      const document = frame.current?.contentDocument;
      const view = frame.current?.contentWindow;
      if (!document || !view) return;
      const element = selector
        .split(", ")
        .flatMap((part) => Array.from(document.querySelectorAll(part)))
        .find((node) => {
          const rect = node.getBoundingClientRect();
          return (
            rect.height > 0 &&
            rect.width > 0 &&
            rect.right > 0 &&
            rect.left < view.innerWidth
          );
        });
      if (!element) return;
      setCaption(label);
      const bounds = element.getBoundingClientRect();
      const left = Math.min(
        view.innerWidth - 25,
        Math.max(12, bounds.left + bounds.width * 0.45),
      );
      const top = Math.max(
        0,
        Math.min(
          document.documentElement.scrollHeight - view.innerHeight,
          view.scrollY + bounds.top - view.innerHeight * 0.4,
        ),
      );
      const y = Math.min(
        view.innerHeight - 24,
        Math.max(12, view.scrollY + bounds.top - top + 10),
      );
      view.scrollTo({ top, behavior: "smooth" });
      setCursor({ x: left, y, tap });
    }
    if (reduced || !snapshot) {
      const timer = window.setTimeout(onFinish, 200);
      return () => window.clearTimeout(timer);
    }
    const timers = [
      window.setTimeout(
        () => inspect("h1, header", "Reading the opening headline", false),
        350,
      ),
      window.setTimeout(
        () =>
          inspect(
            "main h2, section h2, h2, article",
            "Scanning the page sections",
            false,
          ),
        1300,
      ),
      window.setTimeout(
        () =>
          inspect(
            "[data-audit-action], a, button",
            "Highlighting a visitor’s next step",
            true,
          ),
        2600,
      ),
      window.setTimeout(onFinish, 4300),
    ];
    return () => timers.forEach(window.clearTimeout);
  }, [snapshot, onFinish, finished]);

  return (
    <figure ref={figure} className="audit-tour">
      <div className="audit-tour-bar">
        <span>Page walkthrough</span>
        <span>{host}</span>
      </div>
      {snapshot ? (
        <div className="audit-tour-window" aria-hidden="true" inert>
          <iframe
            ref={frame}
            title="Read-only snapshot of the audited page"
            sandbox="allow-same-origin"
            referrerPolicy="no-referrer"
            tabIndex={-1}
            srcDoc={snapshot}
          />
          {cursor && (
            <span
              className="audit-tour-pointer"
              data-tap={cursor.tap}
              style={{ transform: `translate(${cursor.x}px, ${cursor.y}px)` }}
            >
              <MousePointer2 size={27} fill="currentColor" />
            </span>
          )}
        </div>
      ) : null}
      <figcaption>
        <span>
          {snapshot
            ? finished
              ? "Walkthrough complete"
              : caption
            : "This page provided too little visible HTML for a preview."}
        </span>
        {snapshot && <small>Simulated visit · public page snapshot</small>}
      </figcaption>
    </figure>
  );
}
