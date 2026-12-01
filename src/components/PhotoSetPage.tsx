import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GoToSet } from "@/components/GoToSet";
import { getObservances, getPhotos, getRegions, getTemples } from "@/lib/data";
import { formatDate } from "@/lib/calendar";
import { dateTa } from "@/lib/dateTa";
import { eventOf } from "@/lib/photoPack";
import { setSlug } from "@/lib/photoSetLink";
import { sharePicture, shareMeta } from "@/lib/share";
import { photosTa } from "@/lib/viewTa";

/** One day's or event's photographs, as shared (lib/photoSetLink): its first
    photo, and its day, temple and what it was, in English or Tamil. */
async function setOf(slug: string, ta: boolean) {
  const own = await getPhotos();
  const first = own.find((p) => setSlug(p) === slug);
  if (!first) return null;
  const all = own.filter((p) => eventOf(p) === eventOf(first));
  let shown = first;
  if (ta) {
    const temples = (await Promise.all((await getRegions()).map((r) => getTemples(r.id)))).flat();
    shown = photosTa([first], temples, await getObservances())[0] ?? first;
  }
  const title = [ta ? dateTa(shown.date) : formatDate(shown.date.slice(0, 10)), shown.place, shown.occasion].filter(Boolean).join(" · ");
  const count = ta ? `${all.length} புகைப்படங்கள்` : `${all.length} ${all.length === 1 ? "photograph" : "photographs"}`;
  return { first, title, description: [count, shown.note?.title].filter(Boolean).join(" · ") };
}

export async function photoSetMeta(slug: string, ta = false): Promise<Metadata> {
  const s = await setOf(slug, ta);
  return s ? shareMeta({ title: s.title, description: s.description, image: sharePicture(s.first) }) : {};
}

export async function PhotoSetPage({ slug, ta = false }: { slug: string; ta?: boolean }) {
  const s = await setOf(slug, ta);
  if (!s) notFound();
  const href = `${ta ? "/ta" : ""}/photographs?set=${encodeURIComponent(slug)}`;
  return (
    <div className={ta ? "wrap in-ta" : "wrap"} lang={ta ? "ta" : undefined}>
      <GoToSet href={href} label={s.title} />
    </div>
  );
}
