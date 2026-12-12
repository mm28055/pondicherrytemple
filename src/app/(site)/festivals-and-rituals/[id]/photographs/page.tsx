import Link from "next/link";
import { EditPhotos } from "@/components/edit/EditPhotos";
import { BackLink } from "@/components/BackLink";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { pageOf } from "@/lib/festivalList";
import { getObservance, getPhotoFilters, getPhotosForObservance } from "@/lib/data";
import { PhotoWall } from "@/components/PhotoWall";
import { packPhotos } from "@/lib/photoPack";
import { seesFestivalPages } from "@/lib/festivals-access";

type Props = { params: Promise<{ id: string }> };

// Held in reserve until published (lib/festivals): shown only to someone
// signed in to the admin, so decided on each visit, not built ahead.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!(await seesFestivalPages())) return {};
  const o = await getObservance((await params).id);
  return o ? { title: `${o.name}: photographs` } : {};
}

/** Every photograph of a festival or ritual, which can be narrowed by
    temple, deity and year. */
export default async function ObservancePhotosPage({ params }: Props) {
  if (!(await seesFestivalPages())) notFound();
  // a part listed under another (lib/festivalList PARTS_OF) has no page of its own
  const asked = (await params).id;
  if (pageOf(asked) !== asked) redirect(`/festivals-and-rituals/${pageOf(asked)}/photographs`);
  const o = await getObservance(asked);
  if (!o) notFound();
  const photos = await getPhotosForObservance(o.id);
  if (!photos.length) notFound();
  const filters = await getPhotoFilters(photos, ["temples", "deities", "years"]);

  return (
    <div className="wrap">
      <EditPhotos kind="observances" slug={o.id} label={o.name} />
      <header className="page-head no-rule">
        <BackLink className="crumb" href={`/festivals-and-rituals/${o.id}`}>
          ← {o.name}
        </BackLink>
        {o.tamil && (
          <p className="tamil-title" lang="ta">
            {o.tamil}
          </p>
        )}
        <h1 className="name-title">{o.name}</h1>
      </header>
      <section className="section">
        <PhotoWall pack={packPhotos(photos)} layout="all" filters={filters} heads={{ temple: true }} />
      </section>
    </div>
  );
}
