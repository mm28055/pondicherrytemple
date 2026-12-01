"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { Photo } from "@/content/types";

/** On a phone, a handle at the right edge of a page of photographs, as Google
    Docs has: it shows as the page is scrolled, and drawn up or down it runs
    through the whole page at once, a day or event at a time, the months
    rising and falling beside it, the one there marked, the page dimmed behind
    them. Let go, the page stays at that day. (Hidden on wider screens, site.css.) */
export function PhotoScrubber({
  groups,
  months,
  onJump,
}: {
  /** the days and events as shown */
  groups: Photo[][];
  /** the months, each with the place of its first day or event among the groups */
  months: { id: string; label: string; at: number }[];
  /** to the group whose first photo this is */
  onJump: (id: string) => void;
}) {
  const [cur, setCur] = useState(0); // the day or event at the top of the screen
  const [shown, setShown] = useState(false);
  const [drag, setDrag] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const hide = useRef<number | undefined>(undefined);
  const dragging = useRef(false);
  const last = useRef(-1);

  const indexOf = useMemo(() => new Map(groups.map((g, i) => [`photos-${g[0].id}`, i])), [groups]);
  const n = groups.length;

  // as the page scrolls: shown for a moment, and following where it is
  useEffect(() => {
    let frame = 0;
    const where = () => {
      frame = 0;
      const navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-h")) || 0;
      const line = navH + 70;
      let at = 0;
      for (const el of document.querySelectorAll<HTMLElement>(".photo-group-head")) {
        if (el.getBoundingClientRect().top > line) break;
        at = indexOf.get(el.id) ?? at;
      }
      setCur(at);
    };
    const scrolled = () => {
      if (dragging.current) return;
      if (!frame) frame = requestAnimationFrame(where);
      // (not at the very top, where the page's own header is)
      if (window.scrollY < 200) return setShown(false);
      setShown(true);
      window.clearTimeout(hide.current);
      hide.current = window.setTimeout(() => !dragging.current && setShown(false), 1600);
    };
    window.addEventListener("scroll", scrolled, { passive: true });
    return () => {
      window.removeEventListener("scroll", scrolled);
      cancelAnimationFrame(frame);
      window.clearTimeout(hide.current);
    };
  }, [indexOf]);

  const toFinger = (y: number) => {
    const r = track.current?.getBoundingClientRect();
    if (!r || n < 2) return;
    const f = Math.min(1, Math.max(0, (y - r.top - 22) / Math.max(1, r.height - 44)));
    const at = Math.round(f * (n - 1));
    setCur(at);
    if (at !== last.current) {
      last.current = at;
      onJump(groups[at][0].id);
    }
  };

  if (n < 8) return null;
  const f = n > 1 ? cur / (n - 1) : 0;
  const mi = months.reduce((k, m, i) => (m.at <= cur ? i : k), 0);

  return (
    <>
      <div className={`photo-scrub-dim${drag ? " on" : ""}`} aria-hidden="true" />
      <div className={`photo-scrub${shown || drag ? " on" : ""}${drag ? " dragging" : ""}`} ref={track} aria-hidden="true">
        <div className="photo-scrub-at" style={{ "--f": f } as CSSProperties}>
          {drag && (
            <div className="photo-scrub-months">
              {months.map((m, k) =>
                Math.abs(k - mi) > 4 ? null : (
                  <span
                    key={m.id}
                    className={k === mi ? "on" : undefined}
                    style={{ transform: `translateY(${(k - mi) * 46}px)`, opacity: k === mi ? 1 : Math.max(0, 0.9 - Math.abs(k - mi) * 0.2) }}
                  >
                    {m.label}
                  </span>
                )
              )}
            </div>
          )}
          <div
            className="photo-scrub-thumb"
            onPointerDown={(e) => {
              e.preventDefault();
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {}
              dragging.current = true;
              last.current = cur;
              setDrag(true);
              window.clearTimeout(hide.current);
            }}
            onPointerMove={(e) => dragging.current && toFinger(e.clientY)}
            onPointerUp={() => {
              dragging.current = false;
              setDrag(false);
              hide.current = window.setTimeout(() => setShown(false), 1600);
            }}
            onPointerCancel={() => {
              dragging.current = false;
              setDrag(false);
            }}
          >
            <svg width="16" height="22" viewBox="0 0 16 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 8l5-5 5 5M3 14l5 5 5-5" />
            </svg>
          </div>
        </div>
      </div>
    </>
  );
}
