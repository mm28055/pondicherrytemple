import { getFieldNotes, getObservances, getPhotos, getRegions, getTemplesWithPages } from "@/lib/data";
import { FESTIVALS_PUBLISHED, festivalPath } from "@/lib/festivals";
import { templeTa } from "@/content/homeTa";
import { said } from "@/content/saidTa";
import { tamilOf } from "@/lib/tamilPages";
import { MAHOTSAVAM_AT } from "@/lib/festivalList";

/** What the site's search in the header goes by (components/HomeSearch),
    besides the field notes (/field-notes/search-index, /field-notes/text): the
    temples and the festivals and rituals, with their other names and how many
    notes and photographs each has, and the months and days there are
    photographs of. With `ta`, the names in Tamil and the Tamil pages'
    addresses (the English names still found). */
export async function siteSearchIndex(ta = false) {
  const notes = await getFieldNotes();
  const photos = await getPhotos();
  const temples = (await Promise.all((await getRegions()).map((r) => getTemplesWithPages(r.id)))).flat();
  const observances = await getObservances();
  const to = (href: string) => (ta ? (tamilOf(href.split("?")[0]) ?? href.split("?")[0]) + (href.includes("?") ? `?${href.split("?")[1]}` : "") : href);

  const count = (list: string[]) => list.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>());
  const photosOf = count(photos.flatMap((p) => p.temples));
  const notesOf = count(notes.flatMap((n) => n.temples));
  const notesOfFestival = count(notes.flatMap((n) => n.observances));
  const dated = photos.filter((p) => p.dated);
  const months = count(dated.map((p) => p.date.slice(0, 7)));
  const days = count(dated.map((p) => p.date.slice(0, 10)));

  return {
    temples: temples
      .map((t) => {
        const en = t.knownAs ?? t.name;
        const name = ta ? templeTa(t.id, en) : en;
        return {
          name,
          also: [en, t.name, t.shortName].filter((x) => x && x !== name).join(", "),
          href: to(`/${t.region}/${t.id}`),
          notes: notesOf.get(t.id) ?? 0,
          photos: photosOf.get(`${t.region}/${t.id}`) ?? 0,
        };
      })
      .filter((t) => t.notes || t.photos),
    // (until their pages are published, a festival's field notes)
    festivals: observances
      .map((o) => {
        const name = ta ? (o.tamil ?? said(o.name)) : o.name;
        return {
          name,
          also: [o.name, o.alsoKnownAs, o.tamil].filter((x) => x && x !== name).join(", "),
          href: to(FESTIVALS_PUBLISHED ? festivalPath(o.id) : `/field-notes?festival=${encodeURIComponent(o.id)}`),
          notes: notesOfFestival.get(o.id) ?? 0,
        };
      })
      .filter((o) => FESTIVALS_PUBLISHED || o.notes),
    // the Mahotsavam: each temple's great annual festival under its own name (lib/festivalList),
    // going to that temple's notes of it; those named Brahmotsavam first
    mahotsavam: MAHOTSAVAM_AT.map((m, i) => {
      const o = observances.find((x) => x.name.trim() === m.entry);
      const t = temples.find((x) => x.id === m.temple);
      const temple = t ? (ta ? templeTa(t.id, t.knownAs ?? t.name) : (t.knownAs ?? t.name)) : m.temple;
      const n = o ? notes.filter((x) => x.observances.includes(o.id) && x.temples.includes(m.temple)).length : 0;
      return {
        name: ta ? said(m.name) : m.name,
        also: [m.name, m.entry, o?.tamil].filter(Boolean).join(", "),
        temple,
        href: to(`/field-notes?${new URLSearchParams({ festival: o?.id ?? "", temple: m.temple })}`),
        notes: n,
        order: (/brahmotsavam/i.test(m.name) ? 0 : 1) * 100 + i,
      };
    })
      .filter((m) => m.notes)
      .sort((a, b) => a.order - b.order)
      .map(({ order: _, ...m }) => m),
    months: [...months].map(([id, n]) => ({ id, n })).sort((a, b) => b.id.localeCompare(a.id)),
    days: [...days].map(([id, n]) => ({ id, n })).sort((a, b) => b.id.localeCompare(a.id)),
  };
}
