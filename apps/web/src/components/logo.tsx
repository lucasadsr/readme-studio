/** A README in four blocks, in the colors of the current theme. */
export function Logo() {
  return (
    <span className="flex items-center gap-2 display font-bold">
      <svg viewBox="0 0 20 20" className="size-5" aria-hidden>
        <rect width="20" height="7" rx="2" className="fill-success" />
        <rect y="9" width="9" height="6" rx="1.5" className="fill-foreground" />
        <rect x="11" y="9" width="9" height="6" rx="1.5" className="fill-foreground" />
        <rect y="17" width="20" height="3" rx="1.5" className="fill-guide" />
      </svg>
      README Studio
    </span>
  );
}
