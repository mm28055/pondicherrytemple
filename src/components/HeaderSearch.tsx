"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

/* On a computer (where the menu is a line, wider than 1060px) the site has one
   search, a magnifying glass in the header before EN | த, on every page. A
   page with a search of its own (the Field Notes page, a field note, a page
   of photographs) puts its search there in place of the site's
   (components/HomeSearch), working as it did on the page: pressed, the box
   takes the header's line and its suggestions drop over the page. On a phone
   or tablet each page keeps its search where it was. */

const COMPUTER = "(min-width: 1061px)";
/** Whether the screen is a computer's: the menu a line, with the header's search. */
export function useComputer() {
  return useSyncExternalStore(
    (on) => {
      const mq = window.matchMedia(COMPUTER);
      mq.addEventListener("change", on);
      return () => mq.removeEventListener("change", on);
    },
    () => window.matchMedia(COMPUTER).matches,
    () => false,
  );
}

// how many of the page's own searches have taken the header's place (the site's then not shown)
let claims = 0;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());
/** Whether a page's own search has the header's place just now. */
export function useHeaderClaimed() {
  return useSyncExternalStore(
    (on) => {
      listeners.add(on);
      return () => listeners.delete(on);
    },
    () => claims > 0,
    () => false,
  );
}

/** A page's own search in the header (on a computer): `inHeader` whether it is
    there now; `open` opens the box over the header's line; `finish` closes it
    and then does what was picked (once the pop-up's step in the history is
    gone, so that what it does to the address stays: components/DialogBack). */
export function useHeaderSearch(input: RefObject<HTMLInputElement | null>) {
  const computer = useComputer();
  useEffect(() => {
    if (!computer) return;
    claims += 1;
    tell();
    return () => {
      claims -= 1;
      tell();
    };
  }, [computer]);
  const dialog = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  const open = useCallback(() => {
    const d = dialog.current;
    if (!d || d.open) return;
    placeLine(d);
    d.showModal();
    setIsOpen(true);
    input.current?.focus();
  }, [input]);

  const finish = useCallback((then?: () => void) => {
    const d = dialog.current;
    if (!d?.open) return then?.();
    // the address as the search left it (?q=…, kept on the pop-up's step), kept once that step is gone
    const kept = window.location.href;
    let done = false;
    const run = () => {
      if (done) return;
      done = true;
      window.removeEventListener("popstate", popped);
      if (window.location.href !== kept) window.history.replaceState(window.history.state, "", kept);
      then?.();
    };
    // (then a moment for the browser to put the page back where it was, before going on from there)
    const popped = () => setTimeout(run, 120);
    window.addEventListener("popstate", popped);
    d.close();
    setTimeout(run, 400); // (its step already gone: no popstate comes)
  }, []);

  // closed by Back, Escape or a press beside it
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    const shut = () => setIsOpen(false);
    d.addEventListener("close", shut);
    return () => d.removeEventListener("close", shut);
  }, [computer]);

  return { inHeader: computer, dialog, open, finish, isOpen };
}

/** The box over the header's line, under its stripes, as high as the header. */
export function placeLine(d: HTMLElement) {
  const nav = document.querySelector<HTMLElement>(".nav");
  const top = Math.max(0, nav?.querySelector(".stripes")?.getBoundingClientRect().bottom ?? 0);
  const bottom = nav?.getBoundingClientRect().bottom ?? 70;
  d.style.setProperty("--hs-top", `${top}px`);
  d.style.setProperty("--hs-h", `${Math.max(56, bottom - top)}px`);
  // beside a phone's width the box ends at the glass pressed and covers every option of the
  // header before it (from its first link, else from beside the name), the name left in view
  const shown = (s: string) => [...(nav?.querySelectorAll<HTMLElement>(s) ?? [])].find((e) => e.offsetWidth)?.getBoundingClientRect();
  const glass = shown(".home-search-glass");
  if (glass) d.style.setProperty("--hs-right", `${Math.max(0, document.documentElement.clientWidth - glass.right)}px`);
  const links = shown(".nav-links"), name = shown(".brand");
  d.style.setProperty("--hs-left", `${links ? links.left : name ? name.right + 32 : 24}px`);
}

export const GLASS = (size: number) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="M16.5 16.5 21 21" />
  </svg>
);

/** The glass in the header's place for it (components/Nav, #nav-search-slot),
    and the pop-up with the page's search box in it. */
export function HeaderSearchShell({
  search,
  label,
  children,
}: {
  search: ReturnType<typeof useHeaderSearch>;
  label: string;
  children: ReactNode;
}) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => setSlot(document.getElementById("nav-search-slot")), []);
  return (
    <>
      {slot &&
        createPortal(
          <button type="button" className="home-search-glass" aria-label={label} onClick={search.open}>
            {GLASS(22)}
          </button>,
          slot,
        )}
      <dialog
        ref={search.dialog}
        className="home-search"
        aria-label={label}
        onClick={(e) => e.target === e.currentTarget && search.finish()}
      >
        <div className="home-search-line">
          <div className="wrap">{children}</div>
        </div>
      </dialog>
    </>
  );
}
