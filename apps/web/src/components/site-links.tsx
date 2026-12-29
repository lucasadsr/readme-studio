import Link from "next/link";
import { REPO_URL } from "@/lib/site";

/** The way to the pages around the studio. */
export function SiteLinks() {
  return (
    <nav aria-label="More about README Studio">
      <ul className="flex flex-wrap gap-x-4 gap-y-1 [&_a]:text-guide [&_a]:hover:underline">
        <li><Link href="/cards">All the cards</Link></li>
        <li><Link href="/guide">How to create a profile README</Link></li>
        <li><a href={REPO_URL}>Source code</a></li>
      </ul>
    </nav>
  );
}
