import { themeNames } from "@readme-studio/engine";
import type { Metadata } from "next";
import { cn } from "cn";
import { sheetClass } from "@/components/block-images";
import { SitePage, SiteSection } from "@/components/site-page";
import { blockInfo, blockTypes } from "@/lib/blocks";
import { gallery, picturesOf } from "@/lib/gallery";

export const metadata: Metadata = {
  title: "GitHub Stats and Profile README Cards",
  description: "See every animated card for your GitHub profile README: stats, top languages, 3D contribution graph, pinned projects, tech stack, experience and more.",
};

export default function Cards() {
  return (
    <SitePage
      title="Animated cards for your GitHub profile README"
      intro={`There are ${blockTypes.length} cards. Use as many as you like, in any order, in ${themeNames.length} themes. They are SVG pictures saved in your own repository, so they keep working without this site.`}
    >
      {gallery.map(({ title, cards }) => (
        <SiteSection key={title} title={title}>
          {cards.map(({ type, text }) => (
            <article key={type} id={type} className="mt-8 scroll-mt-4">
              <h3 className="font-semibold">{blockInfo[type].label}</h3>
              <p className="max-w-[42rem] text-muted-foreground">{text}</p>
              <div className={cn("mt-3 flex flex-wrap justify-center gap-2 rounded-md border p-3 sm:p-4", sheetClass(false))}>
                {picturesOf(type).map(({ file, still, alt, width, height, wide }) => (
                  <picture key={file} className={cn(wide && "w-full", type === "projects" && "sm:w-[calc(50%-0.25rem)]")}>
                    <source media="(prefers-reduced-motion: reduce)" srcSet={`/cards/${still}`} />
                    <img
                      src={`/cards/${file}`} alt={`${blockInfo[type].label} card: ${alt}`} width={width} height={height}
                      loading={type === "header" ? "eager" : "lazy"} className="h-auto max-w-full"
                    />
                  </picture>
                ))}
              </div>
            </article>
          ))}
        </SiteSection>
      ))}
      <p className="mt-8 text-sm text-muted-foreground">The numbers in these examples are made up. Yours come from GitHub.</p>
    </SitePage>
  );
}
