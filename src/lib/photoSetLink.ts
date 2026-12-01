import type { Photo } from "@/content/types";

/** A day's or event's photographs, by an address of their own to share
    (/photographs/<this>): its day, and its photo set's number where it has
    one ("2026-03-31-412"; a day's photos in no set, the day alone). The same
    in English and Tamil, whose names differ. None for photos of no known day. */
export const setSlug = (p: Photo): string | null =>
  p.dated ? (p.set ? `${p.date.slice(0, 10)}-${p.set}` : p.date.slice(0, 10)) : null;
