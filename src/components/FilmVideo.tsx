"use client";

import { useState, type ComponentProps } from "react";

/** A film's (or a field note's) video. If its file cannot be had (missing from
    storage, or in a form this browser cannot play), a plain line says so in
    its place, instead of a player that silently does nothing. `tile`: the small
    still in a list of films (a frame of the video, where it has no still of
    its own), which says only "Film unavailable". */
export function FilmVideo({ tile = false, ...props }: ComponentProps<"video"> & { tile?: boolean }) {
  const [failed, setFailed] = useState(false);
  // a film wider than it is tall is marked "wide" once its size is known, so its page can give it the full width
  const [wide, setWide] = useState(false);
  if (failed)
    return (
      <span className={tile ? "film-unavailable tile" : "film-unavailable"} role="note">
        {tile ? "Film unavailable" : "This film is unavailable just now."}
      </span>
    );
  return (
    <video
      {...props}
      className={[props.className, wide && "wide"].filter(Boolean).join(" ") || undefined}
      onLoadedMetadata={(e) => {
        setWide(e.currentTarget.videoWidth > e.currentTarget.videoHeight);
        props.onLoadedMetadata?.(e);
      }}
      onError={(e) => {
        setFailed(true);
        props.onError?.(e);
      }}
    />
  );
}
