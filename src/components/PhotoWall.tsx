"use client";

import { HIDDEN_TA } from "@/content/hiddenTa";
import Link from "next/link";
import { FestivalLink } from "@/components/FestivalLink";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import type { Photo, PhotoFilter } from "@/content/types";
import { formatDate } from "@/lib/calendar";
import { stripeRows, useStripeFit } from "@/lib/stripes";
import { takeFromHome } from "@/lib/photoFrom";
import { FilterBar } from "@/components/FilterBar";
import { PhotoSearch, photoHay, readPhotoTerms } from "@/components/PhotoSearch";
import { PhotoScrubber } from "@/components/PhotoScrubber";
import { useComputer } from "@/components/HeaderSearch";
import { setSlug } from "@/lib/photoSetLink";
import { hasTerm, searchForm } from "@/lib/searchWords";
import { dateTa, monthTa } from "@/lib/dateTa";
import { Zoomable } from "@/components/Zoomable";
import { eventOf, photoCount, unpackPhotos, type PhotoPack } from "@/lib/photoPack";
import { editStore } from "@/components/edit/editStore";
import dynamic from "next/dynamic";
// (loaded only in Admin2, never for visitors)
const PhotoDetails = dynamic(() => import("@/components/edit/PhotoDetails").then((m) => m.PhotoDetails));

const PAGE = 30;
/** How many the "lead" layout shows: one large, five small. */
const LEAD = 6;
/** How many photos a one-row strip shows before its link to the rest. */
const STRIP = 6;
/** "all", with a line over each day or event: how many rows of its photos
    show, until its last tile ("+46") opens the rest of them in place. */
const SHOWN_ROWS = 3;

type Props = {
  photos?: Photo[];
  /** in place of `photos`, a long list packed small (lib/photoPack) */
  pack?: PhotoPack;
  /** "lead": how many there are in all, when only the first few are given */
  total?: number;
  /** "lead": on a temple's or festival's page, one photo large and five
      small, with a link to see them all. "all": the page of all of them,
      which can be narrowed and sorted. "strip": a contact strip, rows of
      small photos, under the name of a rite; given seeAll, one row only, its
      last tile (the next photo, dimmed) a link to all of them. "row": one
      row of photos, each its own shape, filling the width exactly (as on
      the home page), under a temple's name on the Temples page. "own": laid
      out by `render` (a field note's), with the same viewer. */
  layout: "lead" | "all" | "strip" | "row" | "own";
  /** "own": draws the photos; `open` opens the one at that place in the list */
  render?: (photos: Photo[], open: (i: number) => void) => ReactNode;
  seeAll?: string;
  /** on a Tamil page: the days, the bar and its choices in Tamil */
  ta?: boolean;
  /** the words of that link, in place of "See all 2.7K photographs" (a Tamil page) */
  seeAllWords?: string;
  /** Rows of buttons to narrow the photos: by temple, festival, deity, year. */
  filters?: PhotoFilter[];
  /** a line shown over every photo in the viewer ("Latest from this temple") */
  note?: string;
  /** "row": its last photo, dimmed, a link to all `total` photographs, counting
      those not shown in the row ("+46"); with no `href`, it opens the viewer
      there instead, to go on through the rest of those given */
  moreLink?: { href?: string; total: number; title?: string };
  /** whether an open photo has its own address (?photo=…); off where many
      walls share a page, so that one address opens only one of them */
  addressable?: boolean;
  /** "all": a line over each day's or event's photographs: its day and what
      it was, and, as asked, its temple and its field note's title */
  /** `here`: the temple whose page it is (its shortest name), named only on
      a heading of another temple's photographs shown there too */
  heads?: { temple?: boolean; note?: boolean; here?: string };
  /** "row": shown as it scrolls into view, as the temple's name beside it is */
  reveal?: boolean;
  /** "lead": in the order given (put in order by hand), not those marked "Show first" first */
  asGiven?: boolean;
};

/** "2026-10" → "October 2026" */
const monthLabel = (ym: string) =>
  new Date(`${ym}-15T12:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

/** The photos of one day or event, together (a photo set's, or a day's). */
const groupOf = eventOf;
/** The photos in runs of one day or event each, in order. */
function runs(list: Photo[]): Photo[][] {
  const out: Photo[][] = [];
  for (const p of list) {
    const last = out[out.length - 1];
    if (last && groupOf(last[0]) === groupOf(p)) last.push(p);
    else out.push([p]);
  }
  return out;
}

const valuesOf = (p: Photo, key: PhotoFilter["key"]) => (key === "years" ? [p.date.slice(0, 4)] : p[key]);
const NO_TEXTS: Record<string, string> | null = null;

/** Photographs of a temple or festival. Press one and it opens over the page,
    whole and as large as the screen allows, with its caption and where it
    belongs; the arrows (or a swipe) go through all of them. An open photo has
    its own address, so it can be sent to someone, and Back closes it. */
export function PhotoWall({ photos: given, pack, total, layout, seeAll, seeAllWords, filters = [], note, addressable = true, moreLink, heads, reveal = false, asGiven = false, ta = false, render }: Props) {
  // Admin2 on: the viewer shows the photo's details as boxes (components/edit/PhotoDetails)
  const editing = useSyncExternalStore(editStore.subscribe, () => editStore.get().editing, () => false);
  const photos = useMemo(() => (pack ? unpackPhotos(pack) : (given ?? [])), [pack, given]);
  const [chosen, setChosen] = useState<Partial<Record<PhotoFilter["key"], string>>>({});
  // (the order is newest first: the choice of the other was taken away, 1 Dec 2026)
  const oldestFirst = false;
  // on a computer the search is in the header (components/HeaderSearch), and the bar is not needed
  const computer = useComputer();
  // "all": the words searched for (Enter in the search box), narrowing to those that have them
  const [searched, setSearched] = useState("");
  // the field notes' whole words, fetched once someone goes to search
  const [texts, setTexts] = useState(NO_TEXTS);
  const fetched = useRef(false);
  const fetchTexts = useCallback(() => {
    if (fetched.current) return;
    fetched.current = true;
    fetch(ta ? "/ta/field-notes/text" : "/field-notes/text")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setTexts)
      .catch(() => (fetched.current = false));
  }, [ta]);
  // each day's or event's words, by its key, to search
  // (with the names of the festivals and rituals any of its photos is tagged with: so that
  // "Karthikai Masam Observances", typed and searched, finds the photos tagged with it)
  const hays = useMemo(() => {
    const out = new Map<string, string>();
    if (layout !== "all") return out;
    const named = new Map((filters.find((f) => f.key === "observances")?.options ?? []).map((o) => [o.id, o.label]));
    const tagged = new Map<string, Set<string>>();
    for (const p of photos) {
      const g = groupOf(p);
      if (!out.has(g)) out.set(g, photoHay(p, texts, ta));
      const s = tagged.get(g) ?? new Set<string>();
      for (const id of p.observances) if (named.has(id)) s.add(named.get(id)!);
      tagged.set(g, s);
    }
    for (const [g, s] of tagged) if (s.size) out.set(g, `${out.get(g)}${searchForm([...s].join(" "))} `);
    return out;
  }, [photos, texts, ta, layout, filters]);
  const [open, setOpen] = useState<number | null>(null);
  const [limit, setLimit] = useState(PAGE);
  // the days and events opened to all their photos (see SHOWN_ROWS)
  const [opened, setOpened] = useState<Set<string>>(new Set());

  const more = useRef<HTMLDivElement>(null);
  // the page of all of them: rows from margin to margin, each photo as wide
  // as suits it, in whole stripes (lib/stripes)
  const wall = useRef<HTMLDivElement>(null);
  const fit = useStripeFit(wall);
  const dialog = useRef<HTMLDialogElement>(null);
  // a finger on the viewer: where it went down, whether two were (a pinch),
  // and whether the words under a photo were scrolled to their top or end then
  const touch = useRef<{ x: number; y: number; pinch: boolean; top: boolean; foot: boolean } | null>(null);
  // whether the last press was a finger: a tap beside the photo does nothing
  const byFinger = useRef(false);

  // the photos in the order they are shown, and stepped through
  const order = useMemo(() => {
    if (layout === "strip" || layout === "own") return photos;
    if (layout === "lead") return asGiven ? photos : [...photos.filter((p) => p.featured), ...photos.filter((p) => !p.featured)];
    const read = searched ? readPhotoTerms(searched, [...hays.values()], new Map()) : [];
    const shown = photos.filter(
      (p) =>
        Object.entries(chosen).every(([key, id]) => !id || valuesOf(p, key as PhotoFilter["key"]).includes(id)) &&
        read.every((r) => r.as.some((a) => hasTerm(hays.get(groupOf(p)) ?? "", a)))
    );
    // oldest first: the days and events turned round, each one's photos still in the order taken
    return oldestFirst ? runs(shown).reverse().flat() : shown;
  }, [photos, chosen, oldestFirst, layout, asGiven, searched, hays]);

  // the days and events, each one's photos together
  const groups = useMemo(() => runs(order), [order]);

  // the months they are in, in the order shown, each with its first day or event: to go to
  const months = useMemo(() => {
    const out: { id: string; label: string; at: number }[] = [];
    groups.forEach((g, at) => {
      const p = g[0];
      const id = p.dated ? p.date.slice(0, 7) : "";
      if (id && !out.some((m) => m.id === id)) out.push({ id, label: ta ? monthTa(id) : monthLabel(id), at });
    });
    return out;
  }, [groups, ta]);
  // going to one: its day loaded (and those before it), then brought up under the bar
  const [goTo, setGoTo] = useState<string | null>(null);
  const goneTo = useRef(0); // (only the last place gone to is set again)
  // (to the group whose first photo it is: from the search, or the phone's quick scroller)
  const jumpToGroup = useCallback(
    (id: string) => {
      const at = groups.findIndex((g) => g[0].id === id);
      if (at < 0) return;
      setLimit((l) => Math.max(l, (at + 2) * 3));
      setGoTo(id);
    },
    [groups]
  );
  useEffect(() => {
    if (!goTo) return;
    const el = document.getElementById(`photos-${goTo}`);
    if (!el) return;
    el.scrollIntoView();
    // its line just under the bars kept at the top (the menu, the back link, the
    // search), set again as the page settles (the back link comes to float, rows are laid out)
    const mine = ++goneTo.current;
    // (until the reader moves the page themselves: then it is theirs)
    const theirs = () => {
      if (mine === goneTo.current) goneTo.current += 1;
      for (const k of ["wheel", "touchstart", "keydown"]) window.removeEventListener(k, theirs);
    };
    for (const k of ["wheel", "touchstart", "keydown"]) window.addEventListener(k, theirs, { passive: true, once: true });
    const align = () => {
      if (mine !== goneTo.current) return;
      // (under whatever is kept at the top: the menu, the back link floating under it, the search's bar on a phone)
      const under = Math.max(...[".nav", ".crumb-float", ".filter-bar"].map((sel) => document.querySelector(sel)?.getBoundingClientRect().bottom ?? 0));
      if (el.isConnected) window.scrollBy(0, el.getBoundingClientRect().top - (under + 4));
    };
    align();
    requestAnimationFrame(align);
    [120, 350, 800, 1500, 2500].forEach((ms) => setTimeout(align, ms));
    setGoTo(null);
  });

  // come to from the home page's search: ?q= (narrowed to those words), ?go= (a month or day, gone to)
  const [goDate, setGoDate] = useState<string | null>(null);
  useEffect(() => {
    if (layout !== "all") return;
    const at = new URLSearchParams(window.location.search);
    if (at.get("q")) setSearched(at.get("q")!);
    if (at.get("go")) setGoDate(at.get("go"));
    // a set shared by its own address (/photographs/<set>, lib/photoSetLink)
    if (at.get("set")) setGoDate(`set:${at.get("set")}`);
  }, [layout]);
  useEffect(() => {
    if (!goDate || !groups.length) return;
    const g = goDate.startsWith("set:")
      ? groups.find((x) => setSlug(x[0]) === goDate.slice(4))
      : groups.find((x) => x[0].dated && x[0].date.startsWith(goDate));
    if (g) jumpToGroup(g[0].id);
    setGoDate(null);
  }, [goDate, groups, jumpToGroup]);
  // a day's or event's photographs shared by their own address: on a phone the
  // phone's own way of sharing (WhatsApp, Messages…), on a computer the link copied
  const [copied, setCopied] = useState<string | null>(null);
  const share = (p: Photo) => {
    const slug = setSlug(p);
    if (!slug) return;
    const url = `${window.location.origin}${ta ? "/ta" : ""}/photographs/${slug}`;
    const title = [ta ? dateTa(p.date) : formatDate(p.date), p.place, p.occasion].filter(Boolean).join(" · ");
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      navigator.share({ title, url }).catch(() => {});
      return;
    }
    navigator.clipboard?.writeText(url).then(() => {
      setCopied(slug);
      setTimeout(() => setCopied((c) => (c === slug ? null : c)), 2200);
    });
  };
  const choose = (key: PhotoFilter["key"], id: string | null) => {
    setChosen((c) => ({ ...c, [key]: id ?? undefined }));
    setLimit(PAGE);
    toTop();
  };
  const search = (q: string) => {
    setSearched(q);
    setLimit(PAGE);
    toTop();
  };
  // a narrowing shown from its start: if the bar is stuck under the menu, the page goes back to the first photos
  const toTop = () => {
    const head = document.querySelector(".page-head");
    if (!head) return;
    const navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-h")) || 0;
    const top = head.getBoundingClientRect().bottom + window.scrollY - navH;
    if (window.scrollY > top) window.scrollTo({ top });
  };
  const searchFilters = filters.filter((f) => f.key === "temples" || f.key === "observances");
  const nameOf = (key: PhotoFilter["key"]) => filters.find((f) => f.key === key)?.options.find((o) => o.id === chosen[key])?.label;
  const narrowed = Boolean(searched) || Object.values(chosen).some(Boolean);

  /* ----- the open photo, kept in the address as ?photo=… ----- */

  // the page it is on: going back to another (the home page), the viewer stays
  // as it is until that page is there, rather than showing this one behind it
  const path = useRef<string | null>(null);
  // whether the open photo was pressed on the home page: closed, it goes back there
  const fromHome = useRef(false);
  useEffect(() => {
    if (!addressable) return;
    path.current = window.location.pathname;
    const photo = new URL(window.location.href).searchParams.has("photo");
    fromHome.current = (takeFromHome() || Boolean(window.history.state?.photoFromHome)) && photo;
    // (kept with this step of the history, so it holds after a reload, or Back from a link in the viewer)
    if (fromHome.current) window.history.replaceState({ ...window.history.state, photoFromHome: true }, "", window.location.href);
  }, [addressable]);

  const fromAddress = useCallback(() => {
    if (!addressable) return;
    if (path.current && path.current !== window.location.pathname) return;
    const id = new URL(window.location.href).searchParams.get("photo");
    const i = id ? order.findIndex((p) => p.id === id) : -1;
    setOpen(i >= 0 ? i : null);
  }, [order, addressable]);

  // a link straight to a photo opens it; Back and Forward open and close it
  useEffect(() => {
    fromAddress();
    window.addEventListener("popstate", fromAddress);
    return () => window.removeEventListener("popstate", fromAddress);
  }, [fromAddress]);

  const addressFor = (i: number | null) => {
    const url = new URL(window.location.href);
    if (i === null) url.searchParams.delete("photo");
    else url.searchParams.set("photo", order[i].id);
    return url.toString();
  };

  const show = (i: number) => {
    setDir(0);
    setUpDown(false);
    if (!addressable) return setOpen(i);
    if (open === null) window.history.pushState({ photo: true }, "", addressFor(i));
    else window.history.replaceState(window.history.state, "", addressFor(i));
    setOpen(i);
  };

  const close = useCallback(() => {
    if (!addressable) return setOpen(null);
    if (window.history.state?.photo || fromHome.current) {
      window.history.back(); // the popstate that follows closes it (or the page is left for the home page)
    } else {
      window.history.replaceState(window.history.state, "", addressFor(null));
      setOpen(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, addressable]);

  // which way the last step went: the next photo comes in a little from that
  // side (site.css, photo-in); 0 when the viewer first opens, a fade alone
  const [dir, setDir] = useState(0);
  // (an up-or-down swipe's photo comes in from below or above instead)
  const [upDown, setUpDown] = useState(false);

  const step = useCallback(
    (by: number, vertical = false) => {
      if (open === null) return;
      const i = (open + by + order.length) % order.length;
      if (addressable) window.history.replaceState(window.history.state, "", addressFor(i));
      setDir(by > 0 ? 1 : -1);
      setUpDown(vertical);
      dialog.current?.scrollTo(0, 0);
      setOpen(i);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [open, order, addressable]
  );

  /* ----- the viewer ----- */

  // open and close it; the page behind stays still while it is open
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open !== null && !d.open) {
      d.showModal();
      // held by the viewer itself, not by something that goes with the photo
      d.focus();
    } else if (open === null && d.open) d.close();
    document.documentElement.style.overflow = open !== null ? "hidden" : "";
    // (and a swipe down to the photo before never pulls the page to reload)
    document.documentElement.style.overscrollBehavior = open !== null ? "none" : "";
  }, [open]);

  useEffect(
    () => () => {
      document.documentElement.style.overflow = "";
      document.documentElement.style.overscrollBehavior = "";
    },
    []
  );

  // the cursor keys go on through the photos wherever the focus is (a click on
  // the photo, or on a button that went with the last photo, leaves it nowhere)
  useEffect(() => {
    if (open === null) return;
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return; // (Alt+← is the browser's Back)
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      // (not while typing in a detail, in Admin2: there they move the cursor)
      if (e.target instanceof HTMLElement && e.target.isContentEditable) return;
      e.preventDefault();
      step(e.key === "ArrowRight" ? 1 : -1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, step]);

  // a two-finger swipe sideways on a touchpad goes to the next or previous
  // photo: one step a swipe, however long it runs on (its wheel events, the
  // glide after the fingers lift among them, stop for a moment before the next)
  const stepRef = useRef(step);
  stepRef.current = step;
  const viewing = open !== null && order.length > 1;
  useEffect(() => {
    const d = dialog.current;
    if (!d || !viewing) return;
    let sum = 0;
    let done = false;
    let quiet: number | undefined;
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); // (nor the browser's own Back on a sideways swipe)
      window.clearTimeout(quiet);
      quiet = window.setTimeout(() => {
        sum = 0;
        done = false;
      }, 220);
      if (done) return;
      sum += e.deltaX;
      if (Math.abs(sum) > 60) {
        done = true;
        stepRef.current(sum > 0 ? 1 : -1);
      }
    };
    d.addEventListener("wheel", wheel, { passive: false });
    return () => {
      d.removeEventListener("wheel", wheel);
      window.clearTimeout(quiet);
    };
  }, [viewing]);

  // a click on the open ground beside the photo, left or right of it, steps
  // back or on; above or below it (or with only one photo), closes it. A tap
  // with a finger does neither: on a phone the ground is too easily touched,
  // so there only the × closes it (user, 19 Nov 2026)
  const besidePhoto = (e: { clientX: number }): -1 | 0 | 1 => {
    if (order.length < 2) return 0;
    const frame = dialog.current?.querySelector(".zoomable-frame");
    if (!frame) return 0;
    const r = frame.getBoundingClientRect();
    return e.clientX < r.left ? -1 : e.clientX > r.right ? 1 : 0;
  };
  const onGround = (e: ReactMouseEvent) => {
    if (e.target !== e.currentTarget || byFinger.current) return;
    const by = besidePhoto(e);
    if (by) step(by);
    else close();
  };
  // (a quick second click steps again, not picking out words in blue)
  const noSelect = (e: ReactMouseEvent) => e.detail > 1 && e.target === e.currentTarget && e.preventDefault();
  const pointer = (e: ReactMouseEvent<HTMLElement>) => {
    const ground = e.target === dialog.current || (e.target as HTMLElement).classList?.contains("photo-viewer-inner");
    dialog.current!.style.cursor = ground && besidePhoto(e) ? "pointer" : "";
  };

  // the arrows beside the photo, at its middle (site.css): where the photo's
  // frame is, measured again as it loads and as the window changes. With words
  // beside it, the right arrow keeps to the screen's edge, clear of them.
  useEffect(() => {
    const d = dialog.current;
    const frame = d?.querySelector<HTMLElement>(".zoomable-frame");
    if (!d || !frame) return;
    // (where it lies, not where it is drawn: as it slides in, it is drawn a
    // little to one side, and the arrows must not slide with it)
    const place = () => {
      let left = 0;
      let top = 0;
      for (let el: HTMLElement | null = frame; el && el !== d; el = el.offsetParent as HTMLElement | null) {
        left += el.offsetLeft;
        top += el.offsetTop;
      }
      d.style.setProperty("--photo-left", `${left}px`);
      d.style.setProperty("--photo-mid", `${top + frame.offsetHeight / 2}px`);
      if (frame.closest(".has-text")) d.style.removeProperty("--photo-right");
      else d.style.setProperty("--photo-right", `${left + frame.offsetWidth}px`);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(frame);
    window.addEventListener("resize", place);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [open]);

  // fetch the next and previous photos ahead, so stepping is instant
  useEffect(() => {
    if (open === null || order.length < 2) return;
    for (const by of [1, -1]) new Image().src = order[(open + by + order.length) % order.length].src;
  }, [open, order]);

  // on the "years" page, load more as the end of the grid comes into view
  useEffect(() => {
    const el = more.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && setLimit((n) => n + PAGE), {
      rootMargin: "800px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [limit, order.length]);

  const tile = (p: Photo, i: number, big = false, width?: number) => (
    <button
      key={p.id}
      className={`photo-tile${big ? " big" : ""}`}
      onClick={() => show(i)}
      aria-label={p.alt || p.caption || (ta ? HIDDEN_TA.photo : "Photograph")}
      style={width ? { width } : undefined}
    >
      <img
        src={big || (width && width > 240) ? p.medium : p.small}
        alt=""
        // (a row's photos only as they come near: a page can have dozens of rows)
        loading={i < LEAD && layout !== "row" ? "eager" : "lazy"}
        style={{ objectPosition: `${p.focus[0]}% ${p.focus[1]}%` }}
      />
    </button>
  );

  const photo = open !== null ? order[open] : null;

  return (
    <>
      {layout === "all" && (
        <>
          {computer ? (
          <PhotoSearch
            ta={ta}
            filters={searchFilters}
            groups={groups}
            hays={hays}
            texts={texts}
            fetchTexts={fetchTexts}
            searched={searched}
            onSearch={search}
            onChoose={(key, id) => choose(key, id)}
            onJump={jumpToGroup}
          />
          ) : (
            <FilterBar
              ta={ta}
              filters={[]}
              chosen={{}}
              onPick={() => {}}
              stripes
              lead={
                  <PhotoSearch
                    ta={ta}
                    filters={searchFilters}
                    groups={groups}
                    hays={hays}
                    texts={texts}
                    fetchTexts={fetchTexts}
                    searched={searched}
                    onSearch={search}
                    onChoose={(key, id) => choose(key, id)}
                    onJump={jumpToGroup}
                  />
              }
            />
          )}
          {narrowed && (
            <p className="notes-count photo-count" aria-live="polite">
              {ta ? `${order.length.toLocaleString("en-GB")} / ${photos.length.toLocaleString("en-GB")} புகைப்படங்கள்` : `${order.length.toLocaleString("en-GB")} of ${photos.length.toLocaleString("en-GB")} photographs`}
              {searchFilters.filter((f) => chosen[f.key]).map((f) => (
                <button key={f.key} type="button" aria-label={ta ? HIDDEN_TA.notOnly(nameOf(f.key)) : `Show all, not only ${nameOf(f.key)}`} onClick={() => choose(f.key, null)}>
                  {nameOf(f.key)} ×
                </button>
              ))}
              {searched && (
                <button type="button" onClick={() => search("")}>
                  “{searched}” ×
                </button>
              )}
              {/* only with more than one to clear: one filter has its own × */}
              {searchFilters.filter((f) => chosen[f.key]).length + (searched ? 1 : 0) > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setChosen({});
                    search("");
                  }}
                >
                  {ta ? "அனைத்தையும் அழி" : "Clear all"}
                </button>
              )}
            </p>
          )}
          {heads && <PhotoScrubber groups={groups} months={months} onJump={jumpToGroup} />}
        </>
      )}

      {layout === "own" ? (
        render?.(order, show)
      ) : layout === "row" ? (
        <PhotoRow photos={order} tile={tile} more={moreLink} open={show} reveal={reveal} />
      ) : layout === "strip" ? (
        seeAll ? (
          // one row: six photos (four on a phone), then the way to the rest
          <div className="photo-strip one-row">
            {order.slice(0, STRIP).map((p, i) => tile(p, i))}
            {order.length > 0 && (
              <Link className="photo-tile photo-strip-all" href={seeAll}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={order[Math.min(order.length - 1, STRIP)].small} alt="" loading="lazy" />
                <span>
                  <span>{seeAllWords ?? "See more images"}</span>
                </span>
              </Link>
            )}
          </div>
        ) : (
          <div className="photo-strip">{order.map((p, i) => tile(p, i))}</div>
        )
      ) : layout === "lead" ? (
        <>
          {order.length >= 4 ? (
            <div className="photo-wall lead">{order.slice(0, LEAD).map((p, i) => tile(p, i, i === 0))}</div>
          ) : (
            <div className="photo-wall">{order.map((p, i) => tile(p, i))}</div>
          )}
          {seeAll && (total ?? order.length) > LEAD && (
            <Link className="arrow-link photo-all" href={seeAll}>
              {seeAllWords ?? `See all ${photoCount(total ?? order.length)} photographs`}
            </Link>
          )}
        </>
      ) : (
        <>
          <div ref={wall} className="photo-rows">
            {fit && (
              <div style={{ "--gap": `${fit.gap}px` } as CSSProperties}>
                {(() => {
                  let i = 0;
                  const rowsOf = (list: Photo[]) =>
                    stripeRows(list, fit.units, fit.h).map((row) => (
                      <div key={row[0].p.id} className="photo-row">
                        {row.map(({ p, units }) => tile(p, i++, false, fit.width(units)))}
                      </div>
                    ));
                  if (!heads) return rowsOf(order.slice(0, limit));
                  // each day or event under a line of its own: its day, what it was, its
                  // note; SHOWN_ROWS of its photos, the last a way to the rest, shown in
                  // place, at whose end a way back to fewer. (Loaded a few at a time.)
                  const at = new Map(order.map((x, k) => [x.id, k]));
                  return groups.slice(0, Math.round(limit / 3)).map((run) => {
                    const p = run[0];
                    const key = groupOf(p);
                    const isOpen = opened.has(key);
                    // the way back to fewer: the day's first photo again, dimmed, its shape
                    const fewer = { id: `fewer-${key}`, width: p.width, height: p.height, fewer: true as const };
                    let rows = stripeRows<Photo | typeof fewer>(isOpen ? [...run, fewer] : run, fit.units, fit.h);
                    const cut = !isOpen && rows.length > SHOWN_ROWS;
                    if (cut) rows = rows.slice(0, SHOWN_ROWS);
                    const before = rows.flat().length - 1; // the photos shown before the last tile
                    const toggle = (open: boolean) =>
                      setOpened((o) => {
                        const n = new Set(o);
                        if (open) n.add(key);
                        else n.delete(key);
                        return n;
                      });
                    return (
                      <Fragment key={`head-${p.id}`}>
                        <div id={`photos-${p.id}`} className="photo-group-head">
                          {setSlug(p) && (
                            <button
                              type="button"
                              className={`photo-share${copied === setSlug(p) ? " done" : ""}`}
                              onClick={() => share(p)}
                              aria-label={ta ? "இந்நாளின் புகைப்படங்களைப் பகிர்க" : "Share these photographs"}
                              title={ta ? "பகிர்க" : "Share these photographs"}
                            >
                              {copied === setSlug(p) ? (
                                <span>{ta ? "இணைப்பு நகலெடுக்கப்பட்டது" : "Link copied"}</span>
                              ) : (
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  <path d="M12 15V3M7 8l5-5 5 5" />
                                  <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
                                </svg>
                              )}
                            </button>
                          )}
                          <span className="date">{p.dated ? (ta ? dateTa(p.date) : formatDate(p.date)) : ta ? "நாள் தெரியவில்லை" : "Day not known"}</span>
                          {p.place && (heads.temple || (heads.here && p.place !== heads.here)) && <span>{p.place}</span>}
                          {p.occasion && <span>{p.occasion}</span>}
                          {heads.note && p.note && (
                            <Link className="note" href={p.note.href}>
                              {p.note.title}
                            </Link>
                          )}
                        </div>
                        {rows.map((row, r) => (
                          <div key={row[0].p.id} className="photo-row">
                            {row.map(({ p: c, units }, k) => {
                              const width = fit.width(units);
                              if ("fewer" in c)
                                return (
                                  <button
                                    key={c.id}
                                    className="photo-tile photo-line-more photo-fewer"
                                    style={{ width }}
                                    onClick={() => {
                                      toggle(false);
                                      // back to the line over them, were it scrolled away
                                      const head = document.getElementById(`photos-${p.id}`);
                                      if (head && head.getBoundingClientRect().top < 0) head.scrollIntoView();
                                    }}
                                  >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={width > 240 ? p.medium : p.small} alt="" loading="lazy" style={{ objectPosition: `${p.focus[0]}% ${p.focus[1]}%` }} />
                                    <span>{ta ? "குறைவாக" : "See fewer"}</span>
                                  </button>
                                );
                              if (cut && r === rows.length - 1 && k === row.length - 1)
                                return (
                                  <button
                                    key={c.id}
                                    className="photo-tile photo-line-more"
                                    style={{ width }}
                                    onClick={() => toggle(true)}
                                    aria-label={ta ? HIDDEN_TA.dayPhotos(photoCount(run.length)) : `All ${photoCount(run.length)} photographs of this day`}
                                  >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={width > 240 ? c.medium : c.small} alt="" loading="lazy" style={{ objectPosition: `${c.focus[0]}% ${c.focus[1]}%` }} />
                                    <span>+{photoCount(run.length - before)}</span>
                                  </button>
                                );
                              return tile(c, at.get(c.id) ?? 0, false, width);
                            })}
                          </div>
                        ))}
                      </Fragment>
                    );
                  });
                })()}
              </div>
            )}
          </div>
          {order.length === 0 && <p className="note-line">{ta ? "பொருந்தும் புகைப்படங்கள் இல்லை." : "No photographs match."}</p>}
          {(heads ? Math.round(limit / 3) < groups.length : limit < order.length) && (
            <div ref={more} aria-hidden="true" style={{ height: 1 }} />
          )}
        </>
      )}

      <dialog
        ref={dialog}
        className="film-viewer photo-viewer"
        data-own-history={addressable ? "" : undefined}
        aria-label={photo?.caption ?? (ta ? HIDDEN_TA.photo : "Photograph")}
        tabIndex={-1}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onPointerDownCapture={(e) => (byFinger.current = e.pointerType === "touch")}
        onClick={onGround}
        onMouseDown={noSelect}
        onMouseMove={pointer}
        // a swipe sideways goes to the next photo, and so does a swipe up (down,
        // to the one before), unless it is scrolling the words under the photo:
        // only one begun with them already at their end steps (user, 19 Nov 2026)
        onTouchStart={(e) => {
          const d = e.currentTarget;
          if (touch.current && e.touches.length > 1) touch.current.pinch = true;
          else
            touch.current = {
              x: e.touches[0].clientX,
              y: e.touches[0].clientY,
              pinch: e.touches.length > 1,
              top: d.scrollTop <= 1,
              foot: d.scrollTop + d.clientHeight >= d.scrollHeight - 1,
            };
        }}
        onTouchEnd={(e) => {
          if (e.touches.length > 0) return; // (a finger still down)
          const t = touch.current;
          touch.current = null;
          // (not after a pinch, nor while the page is pinched larger)
          if (!t || t.pinch || (window.visualViewport?.scale ?? 1) > 1.01) return;
          const dx = e.changedTouches[0].clientX - t.x;
          const dy = e.changedTouches[0].clientY - t.y;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
          else if (Math.abs(dy) > 60 && Math.abs(dy) > Math.abs(dx) && (dy < 0 ? t.foot : t.top)) step(dy < 0 ? 1 : -1, true);
        }}
      >
        {photo && (
          <figure className={`photo-viewer-inner${photo.description ? " has-text" : ""}`} onClick={onGround} onMouseDown={noSelect}>
            <Zoomable key={photo.id} className="photo-in" style={{ "--dir": upDown ? 0 : dir, "--dir-y": upDown ? dir : 0 } as CSSProperties}>
              <img src={photo.src} alt={photo.alt || photo.caption || ""} />
            </Zoomable>
            <figcaption key={`cap-${photo.id}`} className="photo-in-words">
              {note && <span className="photo-viewer-note">{note}</span>}
              {/* its date, where it was, what for, then who took it (not "12 of 2,600": no help in so many) */}
              {!editing && photo.dated && <span className="caps">{ta ? dateTa(photo.date) : formatDate(photo.date)}</span>}
              {photo.tags.length > 0 && (
                <span className="photo-viewer-tags">
                  {photo.tags.map((t, i) => (
                    <Fragment key={t.label}>
                      {i > 0 && " · "}
                      {t.href ? <FestivalLink href={t.href}>{t.label}</FestivalLink> : t.label}
                    </Fragment>
                  ))}
                </span>
              )}
              {/* the occasion, in its shortest form */}
              {photo.short && <span className="caps">{photo.short}</span>}
              {/* Admin2: its day, caption, credit and few words as boxes (components/edit/PhotoDetails) */}
              {editing ? (
                <PhotoDetails id={photo.id} date={photo.date} dated={photo.dated} caption={photo.caption} credit={photo.credit} description={photo.description} />
              ) : (
                <>
                  {photo.caption && <span className="photo-viewer-caption">{photo.caption}</span>}
                  {photo.credit && <span className="photo-viewer-credit">{photo.credit}</span>}
                </>
              )}
              {photo.note && (
                <Link className="arrow-link" href={photo.note.href} title={photo.note.title} aria-label={ta ? HIDDEN_TA.note(photo.note.title) : `Field note: ${photo.note.title}`}>
                  {ta ? "களக்குறிப்பு" : "Field Note"}
                </Link>
              )}
            </figcaption>
            {!editing && photo.description && <p className="photo-viewer-text">{photo.description}</p>}
          </figure>
        )}
        <button className="film-viewer-close" onClick={close} aria-label={ta ? HIDDEN_TA.close : "Close"}>
          ×
        </button>
        {order.length > 1 && (
          <>
            <button className="film-viewer-step prev" onClick={() => step(-1)} aria-label={ta ? HIDDEN_TA.photoBefore : "Previous photograph"}>
              ‹
            </button>
            <button className="film-viewer-step next" onClick={() => step(1)} aria-label={ta ? HIDDEN_TA.photoAfter : "Next photograph"}>
              ›
            </button>
          </>
        )}
      </dialog>
    </>
  );
}

/** One row of photos at the row's height (set in site.css), each its own
    shape, filling the width exactly, as on the home page: as many as fit,
    the last taking what is left (or, were that only a sliver, the others
    each a little wider instead). */
function PhotoRow({
  photos,
  tile,
  more,
  open,
  reveal,
}: {
  photos: Photo[];
  tile: (p: Photo, i: number, big?: boolean, width?: number) => ReactNode;
  more?: Props["moreLink"];
  open: (i: number) => void;
  reveal: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const GAP = 6; // as in site.css, .photo-line
  const placed: { i: number; w: number }[] = [];
  if (size && size.h) {
    let used = 0;
    for (let i = 0; i < photos.length; i++) {
      const gap = placed.length ? GAP : 0;
      const w = (size.h * photos[i].width) / photos[i].height;
      if (used + gap + w <= size.w) {
        placed.push({ i, w });
        used += gap + w;
        continue;
      }
      const left = size.w - used - gap;
      if (left >= size.h * 0.6) placed.push({ i, w: left });
      else if (placed.length) for (const p of placed) p.w += (size.w - used) / placed.length;
      break;
    }
  }
  // whole pixels, the last taking what rounding leaves, so the row ends flush with the page
  const widths = placed.map((p) => Math.floor(p.w));
  if (size && widths.length && placed.length > 0 && Math.ceil(placed.reduce((n, p) => n + p.w, 0) + GAP * (placed.length - 1)) >= size.w - 1)
    widths[widths.length - 1] += size.w - (widths.reduce((n, w) => n + w, 0) + GAP * (widths.length - 1));
  return (
    <div ref={box} className={`photo-line${reveal ? " reveal" : ""}`}>
      {placed.map(({ i }, k) =>
        more && k === placed.length - 1 && (more.href || more.total > placed.length) ? (
          (() => {
            const inner = (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photos[i].small} alt="" loading="lazy" style={{ objectPosition: `${photos[i].focus[0]}% ${photos[i].focus[1]}%` }} />
                {/* how many more there are than the row shows (its last tile counting as one of the rest) */}
                <span>{more.total > placed.length - 1 ? `+${photoCount(more.total - (placed.length - 1))}` : "→"}</span>
              </>
            );
            return more.href ? (
              <Link key="more" className="photo-tile photo-line-more" href={more.href} title={more.title} style={{ width: widths[k] }}>
                {inner}
              </Link>
            ) : (
              <button key="more" className="photo-tile photo-line-more" onClick={() => open(i)} title={more.title} style={{ width: widths[k] }}>
                {inner}
              </button>
            );
          })()
        ) : (
          tile(photos[i], i, false, widths[k])
        )
      )}
    </div>
  );
}
