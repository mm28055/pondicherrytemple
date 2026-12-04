"use client";

import { flushSync } from "react-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Photo, PhotoFilter } from "@/content/types";
import { dateTa, monthTa } from "@/lib/dateTa";
import { hasTerm, nearestWords, searchForm, searchTerms, startsWord } from "@/lib/searchWords";
import { MONTHS, quotesFrom, type Quote } from "./useNoteSearch";
import { HeaderSearchShell, useHeaderSearch } from "./HeaderSearch";
import { said } from "@/content/saidTa";
import { MAHOTSAVAM_HEAD, MAHOTSAVAM_ORDERED, MAHOTSAVAM_SEARCHED } from "@/lib/festivalList";

/** The slug of a photo's field note, from its address (/field-notes/…, /ta/field-notes/…). */
export const noteSlug = (p: Photo) => p.note?.href.split("/").pop() ?? "";

/** Everything a day's or event's photographs can be found by, in search form:
    its day and month, temples, festivals, what it was, its field note's title
    and (once fetched) that note's whole text. */
export function photoHay(p: Photo, texts: Record<string, string> | null, ta = false) {
  const [y, m, d] = p.date.slice(0, 10).split("-").map(Number);
  const parts = [p.place, p.occasion, p.short, ...p.tags.map((t) => t.label), p.note?.title, p.caption, texts?.[noteSlug(p)]];
  if (p.dated) parts.push(`${d} ${MONTHS[m - 1]} ${y}`, ...(ta ? [dateTa(p.date), monthTa(p.date.slice(0, 7))] : []));
  return ` ${searchForm(parts.filter(Boolean).join(" "))} `;
}

/** What is typed, each word with the spellings it is searched as: itself, or,
    when no day's photographs have it, the nearest words that some do. */
export function readPhotoTerms(typed: string, hays: string[], vocab: Map<string, number>) {
  return searchTerms(typed).map((t) => {
    if (/^\d/.test(t) || hays.some((h) => hasTerm(h, t))) return { t, as: [t], fixed: false };
    const near = nearestWords(t, vocab);
    const as = near.length ? near : nearestWords(t, vocab, true);
    return { t, as: as.length ? as : [t], fixed: as.length > 0 };
  });
}

type Suggestion =
  | { type: "words"; label: string; query?: string }
  | { type: "choice"; key: PhotoFilter["key"]; id: string; label: string; count: number; with?: { key: PhotoFilter["key"]; id: string } }
  | { type: "jump"; id: string; label: string; right?: string; quote?: Quote };
type Group = { head?: string; items: Suggestion[] };

const DAY = /^(\d{1,2})(st|nd|rd|t|h)?$/; // (as searchForm leaves "19th": "19t")

/** The search over a page of photographs, in its bar (components/FilterBar), as
    the Field Notes page has it. Pressed, it offers the temples and festivals to
    narrow to and the months to go to; typing narrows these to what fits, and
    adds the days ("19" → 19 March 2026, 19 April 2026…), the field notes by
    their titles, and those with the words in their text: a day, month or note
    goes to its first photographs on the page, a temple or festival narrows
    them, and Enter narrows them to those with the words. The field notes'
    words are fetched only once someone goes to search. */
export function PhotoSearch({
  filters,
  groups,
  hays,
  texts,
  fetchTexts,
  searched,
  onSearch,
  onChoose,
  onJump,
  ta = false,
}: {
  filters: PhotoFilter[];
  /** the days and events as shown, each one's photos together */
  groups: Photo[][];
  /** each of those groups' words (photoHay), by its key (eventOf) */
  hays: Map<string, string>;
  texts: Record<string, string> | null;
  fetchTexts: () => void;
  searched: string;
  onSearch: (q: string) => void;
  onChoose: (key: PhotoFilter["key"], id: string) => void;
  /** to the group whose first photo this is */
  onJump: (id: string) => void;
  ta?: boolean;
}) {
  const [query, setQuery] = useState(searched);
  useEffect(() => setQuery(searched), [searched]);
  const [panel, setPanel] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  // on a computer, the search is the header's (components/HeaderSearch); on a
  // phone, a magnifying glass at the side of the bar, which opens the box across it
  const hs = useHeaderSearch(input);
  const [line, setLine] = useState(false);
  useEffect(() => {
    if (searched) setLine(true);
  }, [searched]);

  // a press elsewhere closes the suggestions, as Escape does
  useEffect(() => {
    if (!panel) return;
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setPanel(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [panel]);

  const vocab = useMemo(() => {
    const out = new Map<string, number>();
    for (const h of hays.values()) for (const w of new Set(h.split(" "))) if (w) out.set(w, (out.get(w) ?? 0) + 1);
    return out;
  }, [hays]);

  const groupsOut = useMemo(() => {
    const terms = searchTerms(query);
    // "Brahmotsavam" or "Mahotsavam" as typed (no photograph has the second's word: not put right)
    const great = terms.length > 0 && MAHOTSAVAM_SEARCHED.some((n) => terms.every((w) => startsWord(` ${searchForm(n)} `, w)));
    const read = great ? terms.map((t) => ({ t, as: [t], fixed: false })) : readPhotoTerms(query, [...hays.values()], vocab);
    const spellings = read.flatMap((r) => r.as);
    const fits = (text: string) => {
      const t = ` ${searchForm(text)} `;
      return read.every((r) => r.as.some((w) => startsWord(t, w)));
    };
    const out: Group[] = [];

    // the words themselves: to narrow to them (put right, when nothing has them)
    if (terms.length) {
      const items: Suggestion[] = [{ type: "words", label: ta ? `“${query.trim()}” உள்ள புகைப்படங்கள் அனைத்தும்` : `Search all photographs for “${query.trim()}”` }];
      if (!great && read.some((r) => r.fixed)) {
        const meant = read.map((r) => (r.fixed ? r.as[0] : r.t)).join(" ");
        items.unshift({ type: "words", label: ta ? `“${meant}” என்றா?` : `Did you mean “${meant}”?`, query: meant });
      }
      out.push({ items });
    }

    // the days and months: a number of a day (19, 19th) finds those days in every
    // month; a month's name, its months; a year, its months
    const nums = terms.filter((t) => /^\d/.test(t));
    const words = terms.filter((t) => !/^\d/.test(t));
    const day = nums.map((t) => t.match(DAY)).find((m) => m && Number(m[1]) >= 1 && Number(m[1]) <= 31);
    const years = nums.filter((t) => /^\d{4}$/.test(t));
    const others = nums.filter((t) => !(DAY.test(t) && day && t.match(DAY)![1] === day[1]) && !/^\d{4}$/.test(t));
    const monthFits = (ym: string) => {
      const [y, m] = ym.split("-").map(Number);
      const names = [searchForm(MONTHS[m - 1]), ...searchForm(monthTa(ym)).split(" ")].filter(Boolean);
      return (
        words.every((w) => names.some((n) => n.startsWith(w) && (w.length >= 3 || n === w))) &&
        years.every((t) => Number(t) === y) &&
        !others.length
      );
    };
    const dated = groups.filter((g) => g[0].dated);
    const dates: Suggestion[] = [];
    if (!terms.length || words.length || nums.length) {
      if (day && terms.length) {
        const seen = new Set<string>();
        for (const g of dated) {
          const p = g[0];
          const date = p.date.slice(0, 10);
          if (seen.has(date) || Number(date.slice(8)) !== Number(day[1]) || !monthFits(date.slice(0, 7))) continue;
          seen.add(date);
          const count = groups.filter((x) => x[0].dated && x[0].date.slice(0, 10) === date).reduce((n, x) => n + x.length, 0);
          const [y, m, d] = date.split("-").map(Number);
          dates.push({ type: "jump", id: p.id, label: ta ? dateTa(date) : `${d} ${MONTHS[m - 1]} ${y}`, right: String(count) });
        }
      } else {
        const seen = new Set<string>();
        for (const g of dated) {
          const ym = g[0].date.slice(0, 7);
          if (seen.has(ym)) continue;
          seen.add(ym);
          if (terms.length && (!monthFits(ym) || (!words.length && !years.length))) continue;
          const count = groups.filter((x) => x[0].dated && x[0].date.startsWith(ym)).reduce((n, x) => n + x.length, 0);
          const [y, m] = ym.split("-").map(Number);
          dates.push({ type: "jump", id: g[0].id, label: ta ? monthTa(ym) : `${MONTHS[m - 1]} ${y}`, right: String(count) });
        }
      }
    }
    const dateItems = dates; // (all of them: the list scrolls)

    // the temples and festivals, to narrow to
    const choices: Group[] = [];
    for (const f of filters) {
      if (f.key !== "temples" && f.key !== "observances") continue;
      const items = f.options
        .filter((o) => !terms.length || fits(o.label))
        .sort((a, b) => a.label.localeCompare(b.label))
        .map((o) => ({ type: "choice" as const, key: f.key, id: o.id, label: o.label, count: o.count }));
      if (items.length) choices.push({ head: f.label, items: terms.length ? items.slice(0, 5) : items });
    }

    // "Brahmotsavam" or "Mahotsavam": every temple's great festival, each narrowing to its temple and festival
    if (great) {
      const temples = filters.find((f) => f.key === "temples")?.options ?? [];
      const items = MAHOTSAVAM_ORDERED.flatMap((m) => {
        const t = temples.find((o) => o.id === m.temple || o.id.endsWith(`/${m.temple}`));
        if (!t) return [];
        const count = groups.reduce((n, g) => n + g.filter((p) => p.observances.includes(m.entryId) && p.temples.includes(t.id)).length, 0);
        return count ? [{ type: "choice" as const, key: "observances" as const, id: m.entryId, with: { key: "temples" as const, id: t.id }, label: `${ta ? said(m.name) : m.name} · ${t.label}`, count }] : [];
      });
      if (items.length) choices.unshift({ head: ta ? MAHOTSAVAM_HEAD.ta : MAHOTSAVAM_HEAD.en, items });
    }

    // with words typed, the dates come first (what is most often looked for); else after the temples and festivals
    if (terms.length) {
      if (dateItems.length) out.push({ head: ta ? "நாட்கள்" : "Dates", items: dateItems });
      out.push(...choices);
    } else {
      out.push(...choices);
      if (dateItems.length) out.push({ head: ta ? "மாதங்கள்" : "Months", items: dateItems });
    }

    // a date alone ("March", "19 March", "2026"): only the dates, not the notes with "marched" in them
    const onlyDates = dateItems.length > 0 && terms.every((t) => /^d/.test(t) || MONTHS.some((m) => searchForm(m).startsWith(t)));
    if (terms.length && !onlyDates) {
      // the field notes by their titles, then those with the words in their text: each to its first photographs
      const notes = new Map<string, Photo>();
      for (const g of groups) if (g[0].note && !notes.has(noteSlug(g[0]))) notes.set(noteSlug(g[0]), g[0]);
      const when = (p: Photo) => (p.dated ? (ta ? dateTa(p.date) : `${Number(p.date.slice(8, 10))} ${MONTHS[Number(p.date.slice(5, 7)) - 1].slice(0, 3)} ${p.date.slice(0, 4)}`) : "");
      const titled = [...notes.values()].filter((p) => fits(p.note!.title));
      if (titled.length)
        out.push({ head: ta ? "களக்குறிப்புகள்" : "Field notes", items: titled.slice(0, 5).map((p) => ({ type: "jump", id: p.id, label: p.note!.title, right: when(p) })) });
      if (texts) {
        const has = new Set(titled.map(noteSlug));
        const inText = [...notes.entries()].filter(([slug]) => !has.has(slug) && texts[slug] && read.every((r) => r.as.some((a) => hasTerm(` ${searchForm(texts[slug])} `, a))));
        const quoted = inText.flatMap(([slug, p]) => {
          const [quote] = quotesFrom(texts[slug], spellings);
          return quote ? [{ type: "jump" as const, id: p.id, label: p.note!.title, right: when(p), quote }] : [];
        });
        if (quoted.length)
          out.push({ head: ta ? `உரையில் · ${inText.length} குறிப்புகள்` : `In the text · ${inText.length} ${inText.length === 1 ? "note" : "notes"}`, items: quoted.slice(0, 5) });
      }
    }
    return out;
  }, [query, hays, vocab, groups, filters, texts, ta]);

  const flat = useMemo(() => groupsOut.flatMap((g) => g.items), [groupsOut]);
  useEffect(() => setActive(-1), [query]);

  const pick = (s: Suggestion) => (hs.inHeader && !(s.type === "words" && s.query) ? hs.finish(() => choose(s)) : choose(s));
  const choose = (s: Suggestion) => {
    setPanel(false);
    input.current?.blur();
    if (s.type === "words") {
      if (s.query) {
        setQuery(s.query);
        setPanel(true);
        input.current?.focus();
        return;
      }
      return onSearch(query.trim());
    }
    if (s.type === "choice") {
      setQuery("");
      if (s.with) onChoose(s.with.key, s.with.id);
      return onChoose(s.key, s.id);
    }
    setQuery(searched); // (a place gone to narrows nothing: the box as it was)
    onJump(s.id);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") return setPanel(false);
    if (e.key === "Enter") {
      e.preventDefault();
      if (flat[active]) pick(flat[active]);
      else pick({ type: "words", label: "" });
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    setPanel(true);
    const step = e.key === "ArrowDown" ? 1 : -1;
    setActive((a) => {
      const next = a + step;
      return next < -1 ? flat.length - 1 : next >= flat.length ? -1 : next;
    });
  };

  const glass = (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M16.5 16.5 21 21" />
    </svg>
  );
  const label = ta ? "புகைப்படங்களில் தேடுக" : "Search photographs";
  let index = -1;

  const searchBox = (
    <div className={`notes-search photo-search${line || hs.inHeader ? " open" : ""}${query ? " filled" : ""}`} ref={box}>
      <button
        type="button"
        className="notes-search-go"
        aria-label={label}
        onClick={() => {
          flushSync(() => {
            setLine(true);
            setPanel(true);
          });
          input.current?.focus();
        }}
      >
        {glass}
      </button>
      {glass}
      <input
        ref={input}
        type="text"
        enterKeyHint="search"
        autoComplete="off"
        role="combobox"
        aria-expanded={panel}
        aria-controls="photo-suggest"
        aria-activedescendant={active >= 0 ? `photo-suggest-${active}` : undefined}
        aria-label={label}
        placeholder={label}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setPanel(true);
        }}
        onFocus={() => {
          fetchTexts();
          setPanel(true);
        }}
        onKeyDown={onKey}
      />
      {(query || line) && (
        <button
          type="button"
          className="notes-search-x"
          aria-label={ta ? "தேடலை அழி" : "Clear the search"}
          onClick={() => {
            setQuery("");
            setPanel(false);
            setLine(false);
            if (searched) onSearch("");
            hs.finish();
          }}
        >
          ×
        </button>
      )}
      {panel && flat.length > 0 && (
        <ul className="notes-suggest" id="photo-suggest" role="listbox" aria-label={ta ? "பரிந்துரைகள்" : "Suggestions"}>
          {groupsOut.map((g, n) => (
            <li key={g.head ?? n} role="presentation">
              {g.head && <div className="notes-suggest-head">{g.head}</div>}
              <ul role="presentation" style={{ listStyle: "none" }}>
                {g.items.map((s) => {
                  index += 1;
                  const at = index;
                  return (
                    <li
                      key={s.type === "choice" ? `${s.key}${s.id}` : s.type === "jump" ? `${g.head}${s.id}${s.label}` : `words${s.query ?? ""}`}
                      id={`photo-suggest-${at}`}
                      role="option"
                      aria-selected={active === at}
                      className={active === at ? "notes-suggest-item on" : "notes-suggest-item"}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => pick(s)}
                    >
                      <span>
                        {s.label}
                        {s.type === "jump" && s.quote && (
                          <small className="notes-suggest-quote">
                            {s.quote.before}
                            <b>{s.quote.word}</b>
                            {s.quote.after}
                          </small>
                        )}
                      </span>
                      {s.type === "choice" && <span>{s.count}</span>}
                      {s.type === "jump" && s.right && <span>{s.right}</span>}
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
  return hs.inHeader ? (
    <HeaderSearchShell search={hs} label={label}>
      {searchBox}
    </HeaderSearchShell>
  ) : (
    searchBox
  );
}

