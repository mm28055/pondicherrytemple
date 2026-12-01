import type { Metadata } from "next";
import { PhotoSetPage, photoSetMeta } from "@/components/PhotoSetPage";

type Props = { params: Promise<{ set: string }> };

// made the first time each is asked for, and kept (there are hundreds)
export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return photoSetMeta((await params).set);
}

/** A day's or event's photographs, by an address of their own, to share
    (components/PhotoSetPage). In Tamil: /ta/photographs/<set>. */
export default async function PhotoSet({ params }: Props) {
  return <PhotoSetPage slug={(await params).set} />;
}
