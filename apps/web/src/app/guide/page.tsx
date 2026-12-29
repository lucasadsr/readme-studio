import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SitePage, SiteSection } from "@/components/site-page";
import { CONFIG_FILE } from "@/lib/export";
import { WORKFLOW_FILE } from "@/lib/workflow";

export const metadata: Metadata = {
  title: "How to Create a GitHub Profile README",
  description: "Create the repository GitHub shows on your profile, decide what to write, and add animated cards that update every day. By hand or with a free generator.",
};

const questions: [question: string, answer: ReactNode][] = [
  ["Why is my README not showing on my profile?",
    <>Check four things: the repository has exactly the same name as your username, it is public, the file is called <code>README.md</code> and sits outside any folder, and it is not empty.</>],
  ["I already have a README. Will I lose it?",
    "No. README Studio asks first, and you choose between replacing it and putting the cards above it. Either way, the old version stays in the history of your repository."],
  ["What can README Studio access in my account?",
    <>Only the repositories you choose, and your profile repository is enough. There it can write files and workflows, which is how the README and the daily update get in. You can <a href="https://github.com/settings/installations">remove it</a> whenever you want, or skip it altogether and download a zip.</>],
  ["What happens to my profile if this site goes offline?",
    "Nothing. The cards are files in your own repository, and the daily update runs there too."],
  ["Can I change it later?",
    <>Yes. Your browser keeps the draft. On another computer, press “Open a saved page” and choose the <code>{CONFIG_FILE}</code> of your profile repository.</>],
  ["Can I write my own text around the cards?",
    <>Yes. The update only touches what is between the two <code>readme-studio</code> comments in your README. Everything outside them is yours.</>],
  ["Are my private repositories counted?",
    <>Not at first, because the update only reads public data. To count them, save a personal token as a secret and follow the comment in <code>{WORKFLOW_FILE}</code>.</>],
];

export default function Guide() {
  return (
    <SitePage
      title="How to create a GitHub profile README"
      intro="A profile README is the text at the top of a GitHub profile. It is an ordinary README, kept in a repository named after you, and it is the first thing people see when they open your page."
    >
      <div className="max-w-[42rem] [&_a]:text-guide [&_a]:hover:underline [&_code]:rounded-sm [&_code]:bg-muted [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.875em] [&_li]:mt-2 [&_ol]:mt-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6">
        <SiteSection title="Create the repository">
          <ol>
            <li><a href="https://github.com/new">Create a repository</a> with exactly the same name as your username. If you are <code>octocat</code>, it is <code>octocat/octocat</code>.</li>
            <li>Make it public and add a README.</li>
            <li>Edit <code>README.md</code> in Markdown and commit. GitHub shows it on your profile.</li>
          </ol>
        </SiteSection>

        <SiteSection title="Decide what to write">
          <p>People open your profile to find out what you do and whether to look further. A short page answers that better than a long one:</p>
          <ul>
            <li>What you do, in one line.</li>
            <li>Two to four projects worth opening, each with a sentence about what it is.</li>
            <li>The tools you know well, instead of every tool you have tried.</li>
            <li>Where to reach you.</li>
          </ul>
        </SiteSection>

        <SiteSection title="Add animated cards">
          <p>GitHub removes scripts and styles from a README, but it shows pictures, and an SVG picture can move. That is how animated profiles are made. README Studio draws those pictures for you:</p>
          <ol>
            <li><Link href="/">Type your username</Link>. The page comes filled in with your pinned repositories, languages, contributions and links.</li>
            <li>Drag the <Link href="/cards">cards</Link> around, change any text and pick a theme.</li>
            <li>Publish it to your profile repository, or download a zip and upload the files yourself.</li>
          </ol>
        </SiteSection>

        <SiteSection title="Keep the numbers up to date">
          <p>A picture with your stats is only right on the day it is made. The files from README Studio include a GitHub Action that runs in your repository and redraws the cards every day, so you do not have to come back.</p>
        </SiteSection>

        <SiteSection title="Questions">
          {questions.map(([question, answer]) => (
            <div key={question} className="mt-6">
              <h3 className="font-semibold">{question}</h3>
              <p className="!mt-1 text-muted-foreground">{answer}</p>
            </div>
          ))}
        </SiteSection>
      </div>
    </SitePage>
  );
}
