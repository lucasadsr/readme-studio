import { type Image, type Section, stillFrame } from "@readme-studio/engine";
import { memo } from "react";
import { cn } from "cn";

/** The colors GitHub puts behind a README. */
export const sheetClass = (light: boolean) => (light ? "border-[#d1d9e0] bg-white" : "border-[#3d444d] bg-[#0d1117]");
const lineClass = (light: boolean) => (light ? "border-[#d1d9e0]" : "border-[#3d444d]");
export const quietClass = (light: boolean) => cn(lineClass(light), light ? "text-[#59636e]" : "text-[#9198a1]");

/** The same card shows up in the page and in miniatures, so its still version is prepared once. */
const stillSources = new WeakMap<Image, string>();
const encode = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
function stillSource(image: Image): string {
  const source = stillSources.get(image) ?? encode(stillFrame(image.svg));
  stillSources.set(image, source);
  return source;
}

/**
 * Cards are shown through <img>, as on GitHub: no scripts, no outside fonts, and
 * text typed by the user can never run as markup in this page.
 */
export const Card = memo(function Card({ image, still, className }: { image: Image; still: boolean; className?: string }) {
  return (
    <img
      src={still ? stillSource(image) : encode(image.svg)} alt={image.alt} width={image.width}
      draggable={false} className={cn("inline-block h-auto max-w-full align-middle", className)}
    />
  );
});

/** One block, laid out as GitHub does it. */
export function BlockImages({ section, light, still, inline = false }: {
  section: Section; light: boolean; still: boolean;
  /** Uses only elements that are allowed inside a button. */
  inline?: boolean;
}) {
  const [Title, Body] = inline ? (["span", "span"] as const) : (["h2", "p"] as const);
  return (
    <>
      {section.title && (
        <Title className={cn("mt-2 mb-4 block border-b pb-2", lineClass(light))}>
          <Card image={section.title} still={still} />
        </Title>
      )}
      {/* The spaces between images matter: they are inline in the README too */}
      <Body className="block text-center">
        {section.images.map((image) => <span key={image.file}><Card image={image} still={still} />{" "}</span>)}
      </Body>
    </>
  );
}

/** The real block, small. */
export function Miniature({ section, light, width }: { section: Section; light: boolean; width: number }) {
  return (
    <span aria-hidden className="pointer-events-none block w-[880px] shrink-0" style={{ zoom: width / 880 }}>
      <BlockImages section={section} light={light} still inline />
    </span>
  );
}
