"use client";

import { PersonIcon } from "@primer/octicons-react";
import { useState } from "react";
import { cn } from "cn";

/** The person's GitHub picture, or a plain figure while there is no one to show. */
export function Avatar({ login, className }: { login: string | null; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const shape = cn("rounded-full border bg-muted", className);
  if (!login || failed === login) {
    return <span aria-hidden className={cn("flex items-center justify-center text-strong", shape)}><PersonIcon className="size-1/2" /></span>;
  }
  return (
    <img
      src={`https://github.com/${encodeURIComponent(login)}.png?size=400`} alt="" referrerPolicy="no-referrer"
      onError={() => setFailed(login)} className={cn("object-cover", shape)}
    />
  );
}
