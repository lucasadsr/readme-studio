import { stillFrame } from "@readme-studio/engine";
import type { BlockType } from "./blocks";
import { sampleRest, sampleTop } from "./sample";

/** What the page about the cards says of each one. */
export const gallery: { title: string; cards: { type: BlockType; text: string }[] }[] = [
  {
    title: "Filled in from your GitHub",
    cards: [
      { type: "header", text: "A wide banner with a terminal that types. It starts with your name, the first line of your bio, your main languages and the year you joined GitHub." },
      { type: "links", text: "Buttons to your GitHub, your website and the social accounts listed on your profile. You can have up to eight." },
      { type: "about", text: "Your bio next to quick facts, such as your company, your city and your website." },
      { type: "projects", text: "One card per repository, with its description, topics and stars. It starts with the repositories you pinned, or with your most starred ones if you pinned none, and accepts projects from anywhere." },
      { type: "stats", text: "All your contributions since you joined, those of the last 12 months, your repositories and your stars." },
      { type: "languages", text: "Your most used languages. Every repository weighs the same, so one huge project does not take over the chart." },
      { type: "heatmap", text: "Your contribution graph of the last year as a 3D city, where busy days become tall buildings." },
    ],
  },
  {
    title: "Yours to write",
    cards: [
      { type: "work", text: "Your work experience on a timeline: role, company, period and the technologies of each job." },
      { type: "steps", text: "How you work, in up to four steps, with the tools you use along the way." },
      { type: "stack", text: "Your tech stack in groups, such as front-end and back-end. It starts with the languages of your repositories." },
      { type: "footer", text: "A closing line for the end of the page." },
    ],
  },
];

export interface Picture { file: string; still: string; alt: string; width: number; height: number; wide: boolean }

const pictures = new Map<string, Picture[]>();
/** File name to content. Each picture has its own address, so that image search can find it. */
export const pictureFiles = new Map<string, string>();

for (const { blockId, images } of [sampleTop("", "emerald", false), ...sampleRest("emerald")]) {
  pictures.set(blockId, images.map(({ file, svg, alt, width: shown }) => {
    const still = file.replace(/\.svg$/, ".still.svg");
    pictureFiles.set(file, svg).set(still, stillFrame(svg));
    const [, width, height] = /width="([\d.]+)" height="([\d.]+)"/.exec(svg)!.map(Number);
    return { file, still, alt, width: width!, height: height!, wide: shown !== undefined && shown !== "49%" };
  }));
}

export const picturesOf = (type: BlockType): Picture[] => pictures.get(type) ?? [];
