"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** A shared set of photographs' own address (app/(site)/photographs/[set]):
    what a link shows when shared is this page's (its first photo, its day and
    what it was); someone who opens it goes on at once to the Photographs page,
    at that set (in place of this step in the history, so Back leaves). */
export function GoToSet({ href, label }: { href: string; label: string }) {
  const router = useRouter();
  useEffect(() => router.replace(href), [router, href]);
  return (
    <p className="note-line" style={{ padding: "40px 0" }}>
      <Link className="arrow-link" href={href}>
        {label}
      </Link>
    </p>
  );
}
