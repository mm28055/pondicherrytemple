"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { searchForm, searchTerms, startsWord } from "@/lib/searchWords";
import { MONTHS, useNoteSearch, type BrowsedNote, type NoteFilter, type Quote } from "./useNoteSearch";
import { GLASS, placeLine } from "./HeaderSearch";
import { WRITINGS_TA } from "@/content/writingsTa";
import { dateTa, monthTa } from "@/lib/dateTa";

type SiteIndex = {
  temples: { name: string; also: string; href: string; notes: number; photos: number }[];
  festivals: { name: string; also: string; href: string; notes: number }[];
  mahotsavam: { name: string; also: string; temple: string; href: string; notes: number }[];
  months: { id: string; n: number }[];
  days: { id: string; n: number }[];
};
type Item = { href: string; label: string; right?: string; quote?: Quote };
type Group = { head?: string; items: Item[] };

const NONE: never[] = [];
const DAY = /^(\d{1,2})(st|nd|rd|t|h)?$/; // (as searchForm leaves "19th": "19t")
const n = (x: number, one: string, many: string) => `${x.toLocaleString("en-GB")} ${x === 1 ? one : many}`;

/** Its words, in English and on the Tamil pages in Tamil. */
const WORDS = {
  en: {
    label: "Search the site",
    placeholder: "Search temples, festivals, dates, field notes",
    notesFor: (q: string) => `Search the field notes for “${q}”`,
    photosFor: (q: string) => `Search the photographs for “${q}”`,
    temples: "Temples",
    photographs: "Photographs",
    festivals: "Festivals & Rituals",
    mahotsavam: "Mahotsavam: each temple's great festival",
    fieldNotes: "Field notes",
    notes: (x: number) => n(x, "note", "notes"),
    photos: (x: number) => n(x, "photo", "photos"),
    close: "Close the search",
    suggestions: "Suggestions",
  },
  ta: {
    label: "தளத்தில் தேடுக",
    placeholder: "கோயில்கள், திருவிழாக்கள், நாட்கள், குறிப்புகள்",
    notesFor: (q: string) => WRITINGS_TA.searchAll(q),
    photosFor: (q: string) => `“${q}” உள்ள புகைப்படங்கள் அனைத்தும்`,
    temples: "கோயில்கள்",
    photographs: "புகைப்படங்கள்",
    festivals: "திருவிழாக்கள் & சடங்குகள்",
    mahotsavam: "மகோற்சவம்: ஒவ்வொரு கோயிலின் பெருவிழா",
    fieldNotes: WRITINGS_TA.notes,
    notes: (x: number) => `${x.toLocaleString("en-GB")} ${x === 1 ? "குறிப்பு" : "குறிப்புகள்"}`,
    photos: (x: number) => `${x.toLocaleString("en-GB")} புகைப்படங்கள்`,
    close: "தேடலை மூடுக",
    suggestions: WRITINGS_TA.suggestions,
  },
};

/** The search in the home page's header: a magnifying glass (under the menu
    button on a phone, before EN | த on a computer). Pressed, the box takes the
    header's line and the suggestions drop over the page, frosted like the
    menu: the temples, their photographs, the days and months there are
    photographs of (going to that place on the Photographs page), the
    festivals and rituals, and the field notes by month, title and text. A
    <dialog>, so that Back closes it (components/DialogBack). What it goes by
    is fetched only once it is opened. */
export function HomeSearch({ ta = false }: { ta?: boolean }) {
  const W = ta ? WORDS.ta : WORDS.en;
  const base = ta ? "/ta" : "";
  const monthName = (ym: string) => (ta ? monthTa(ym) : `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`);
  const dayName = (date: string) => (ta ? dateTa(date) : `${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`);
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const words = useDeferredValue(query);
  const [active, setActive] = useState(-1);
  const [site, setSite] = useState<SiteIndex | null>(null);
  const [notes, setNotes] = useState<{ rows: BrowsedNote[]; filters: NoteFilter[] } | null>(null);
  const [texts, setTexts] = useState<Record<string, string> | null>(null);
  const fetched = useRef(false);

  const fetchAll = useCallback(() => {
    if (fetched.current) return;
    fetched.current = true;
    const get = (u: string) => fetch(u).then((r) => (r.ok ? r.json() : Promise.reject()));
    // each shown as it comes (the notes' whole text, the largest, last)
    const again = () => (fetched.current = false);
    get(`${base}/search-index`).then(setSite).catch(again);
    get(`${base}/field-notes/search-index`).then(setNotes).catch(again);
    get(`${base}/field-notes/text`).then(setTexts).catch(again);
  }, [base]);

  const open = () => {
    fetchAll();
    const d = dialog.current;
    if (!d) return;
    placeLine(d); // the box over the header's line, under its stripes
    d.showModal();
    input.current?.focus();
  };
  const close = () => dialog.current?.close();

  // the months only: the temples and festivals are this search's own
  const monthFilter = useMemo(() => (notes?.filters ?? NONE).filter((f) => f.key === "month"), [notes]);
  const { groups: noteGroups } = useNoteSearch({ rows: notes?.rows ?? NONE, filters: monthFilter, texts, query: words, ta });

  const groups = useMemo(() => {
    const terms = searchTerms(words);
    const out: Group[] = [];
    if (!terms.length) return out;
    const q = words.trim();
    const fits = (...names: string[]) => {
      const t = ` ${searchForm(names.join(" "))} `;
      return terms.every((w) => startsWord(t, w));
    };
    out.push({
      items: [
        { href: `${base}/field-notes?${new URLSearchParams({ q })}`, label: W.notesFor(q) },
        { href: `${base}/photographs?${new URLSearchParams({ q })}`, label: W.photosFor(q) },
      ],
    });
    if (!site) return out;

    // dates: a day's number (19, 19th) finds those days in every month; a month's name, its months; a year, its months
    const nums = terms.filter((t) => /^\d/.test(t));
    const named = terms.filter((t) => !/^\d/.test(t));
    const dm = nums.map((t) => t.match(DAY)).find((m) => m && Number(m[1]) >= 1 && Number(m[1]) <= 31);
    const day = dm ? Number(dm[1]) : null;
    const years = nums.filter((t) => /^\d{4}$/.test(t));
    const others = nums.filter((t) => !/^\d{4}$/.test(t) && !(day !== null && Number(t.match(DAY)?.[1]) === day));
    // (a month by its English name, or as the Tamil pages write it)
    const namesOf = (i: number) => [searchForm(MONTHS[i]), searchForm(monthTa(`2026-${String(i + 1).padStart(2, "0")}`)).trim().split(" ")[0]];
    const isMonth = (t: string) => t.length >= 3 && MONTHS.some((_, i) => namesOf(i).some((m) => m.startsWith(t)));
    const monthFits = (ym: string) =>
      named.every((w) => isMonth(w) && namesOf(Number(ym.slice(5, 7)) - 1).some((m) => m.startsWith(w))) &&
      years.every((y) => ym.startsWith(y)) &&
      !others.length;
    const dateOnly = terms.every((t) => /^\d/.test(t) || isMonth(t));

    // the temples, and their photographs
    const temples = site.temples.filter((t) => fits(t.name, t.also) || fits(t.name));
    if (temples.length)
      out.push({ head: W.temples, items: temples.slice(0, 5).map((t) => ({ href: t.href, label: t.name, right: t.notes ? W.notes(t.notes) : undefined })) });
    const photos: Item[] = temples.filter((t) => t.photos).slice(0, 5).map((t) => ({ href: `${t.href}/photographs`, label: t.name, right: W.photos(t.photos) }));
    if (dateOnly && (day !== null ? true : named.length || years.length)) {
      if (day !== null)
        for (const d of site.days)
          if (Number(d.id.slice(8)) === day && monthFits(d.id.slice(0, 7)))
            photos.push({ href: `${base}/photographs?go=${d.id}`, label: dayName(d.id), right: W.photos(d.n) });
      if (day === null)
        for (const m of site.months) if (monthFits(m.id)) photos.push({ href: `${base}/photographs?go=${m.id}`, label: monthName(m.id), right: W.photos(m.n) });
    }
    if (photos.length) out.push({ head: W.photographs, items: photos });

    const festivals = site.festivals.filter((f) => fits(f.name, f.also) || fits(f.name));
    if (festivals.length)
      out.push({ head: W.festivals, items: festivals.slice(0, 5).map((f) => ({ href: f.href, label: f.name, right: f.notes ? W.notes(f.notes) : undefined })) });
    // "Brahmotsavam" or "Mahotsavam" brings every temple's great
    // festival, those named Brahmotsavam first (lib/siteSearchIndex)
    const great = site.mahotsavam ?? [];
    if (great.length && (fits("Mahotsavam மகோற்சவம்") || fits("Brahmotsavam பிரம்மோற்சவம்")))
      out.push({ head: W.mahotsavam, items: great.map((m) => ({ href: m.href, label: `${m.name} · ${m.temple}`, right: W.notes(m.notes) })) });

    // the field notes: by month, by title, and (unless only a date was typed) by their text
    for (const g of noteGroups) {
      if (!g.head) continue; // (its own "search all notes": given above)
      const items: Item[] = g.items.flatMap((s) =>
        s.type === "choice"
          ? [{ href: `${base}/field-notes?${new URLSearchParams({ [s.key]: s.id })}`, label: s.label, right: W.notes(s.count) }]
          : s.type === "note"
            ? [{ href: s.href, label: s.label, right: s.date, quote: s.quote }]
            : [],
      );
      const inText = g.items.some((s) => s.type === "note" && s.quote);
      if (!items.length || (inText && dateOnly)) continue;
      out.push({ head: g.items[0]?.type === "choice" ? W.fieldNotes : g.head, items });
    }
    return out;
  }, [words, site, noteGroups, W, base, ta]);

  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  useEffect(() => setActive(-1), [words]);

  // (each a link, which the pop-ups' Back rule follows in place of its step: components/DialogBack)
  const go = (i: number) => document.querySelector<HTMLAnchorElement>(`#home-suggest-${i} a`)?.click();
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (flat.length) go(Math.max(0, active));
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const step = e.key === "ArrowDown" ? 1 : -1;
    setActive((a) => {
      const next = a + step;
      return next < -1 ? flat.length - 1 : next >= flat.length ? -1 : next;
    });
  };

  let at = -1;
  return (
    <>
      <button type="button" className="home-search-glass" aria-label={W.label} onClick={open}>
        {GLASS(22)}
      </button>
      <dialog
        ref={dialog}
        className="home-search"
        aria-label={W.label}
        // a press on the page beside the box and its suggestions closes it
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <div className="home-search-line">
          <div className="wrap">
            <div className={`notes-search open${query ? " filled" : ""}`}>
              {GLASS(18)}
              <input
                ref={input}
                type="text"
                enterKeyHint="search"
                autoComplete="off"
                role="combobox"
                aria-expanded={flat.length > 0}
                aria-controls="home-suggest"
                aria-activedescendant={active >= 0 ? `home-suggest-${active}` : undefined}
                aria-label={W.label}
                placeholder={W.placeholder}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onKey}
              />
              <button type="button" className="notes-search-x" aria-label={W.close} onClick={close}>
                ×
              </button>
              {flat.length > 0 && (
                <ul className="notes-suggest home-suggest" id="home-suggest" role="listbox" aria-label={W.suggestions}>
                  {groups.map((g, k) => (
                    <li key={g.head ?? k} role="presentation">
                      {g.head && <div className="notes-suggest-head">{g.head}</div>}
                      <ul role="presentation" style={{ listStyle: "none" }}>
                        {g.items.map((it) => {
                          at += 1;
                          const i = at;
                          return (
                            <li
                              key={`${g.head}${it.href}${it.label}`}
                              id={`home-suggest-${i}`}
                              role="option"
                              aria-selected={active === i}
                              className={active === i ? "notes-suggest-item on" : "notes-suggest-item"}
                              onMouseDown={(e) => e.preventDefault()}
                            >
                              <a href={it.href} tabIndex={-1}>
                              <span>
                                {it.label}
                                {it.quote && (
                                  <small className="notes-suggest-quote">
                                    {it.quote.before}
                                    <b>{it.quote.word}</b>
                                    {it.quote.after}
                                  </small>
                                )}
                              </span>
                              {it.right && <span>{it.right}</span>}
                              </a>
                            </li>
                          );
                        })}
                      </ul>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
