import { StarIcon } from "@primer/octicons-react";
import { Button } from "@/components/ui/button";
import { REPO_URL } from "@/lib/site";

/** Opens the repository, since only GitHub itself can take the star. In a new tab, so that the page being made stays open. */
export function StarButton({ className }: { className?: string }) {
  return (
    <Button asChild variant="outline" className={className}>
      <a href={REPO_URL} target="_blank" rel="noreferrer" aria-label="Star README Studio on GitHub" title="Star README Studio on GitHub">
        <StarIcon /> <span className="max-sm:hidden">Star</span>
      </a>
    </Button>
  );
}
