"use client";

import type { Config, GitHubData } from "@readme-studio/engine";
import { LinkExternalIcon } from "@primer/octicons-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { blockName } from "@/lib/blocks";
import { CONFIG_FILE, downloadZip, type Problem, zipName } from "@/lib/export";
import { ACTION_REF } from "@/lib/workflow";

function GitHubLink({ href, children }: { href: string; children: string }) {
  return (
    <Button asChild variant="outline" size="sm" className="mt-2">
      <a href={href} target="_blank" rel="noreferrer">{children} <LinkExternalIcon /></a>
    </Button>
  );
}

/** Stands in the way of a download or a publication while a field has a problem. */
export function ProblemsDialog({ open, onOpenChange, config, problems, onFix }: {
  open: boolean; onOpenChange: (open: boolean) => void; config: Config;
  problems: Problem[]; onFix: (blockId: string | null) => void;
}) {
  const broken = [...new Set(problems.map((p) => p.blockId))].map((id) => {
    const block = config.blocks.find((b) => b.id === id);
    return { id, name: block ? blockName(block) : "terminal name" };
  });

  return (
    <Dialog open={open && broken.length > 0} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">Something is missing</DialogTitle>
          <DialogDescription>Fill in the marked fields, then try again.</DialogDescription>
        </DialogHeader>
        <ul className="flex flex-wrap gap-2">
          {broken.map(({ id, name }) => (
            <li key={id ?? "page"}><Button variant="outline" onClick={() => onFix(id)}>Fix {name}</Button></li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

/** Opens after the download, with the shortest way to put the files on GitHub. */
export function ExportDialog({ open, onOpenChange, config, data }: {
  open: boolean; onOpenChange: (open: boolean) => void; config: Config; data: GitHubData;
}) {
  const user = config.username;
  const repo = `https://github.com/${user}/${user}`;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">Now put it on GitHub</DialogTitle>
          <DialogDescription>{zipName(config)} is in your downloads.</DialogDescription>
        </DialogHeader>
        <ol className="flex list-decimal flex-col gap-4 pl-5 marker:font-semibold">
          <li>Extract the zip.</li>
          {data.profileRepo ? (
            <li>
              Drag everything inside the folder to the upload page{ACTION_REF && ", with the hidden .github folder"}. It replaces your current README.<br />
              <GitHubLink href={`${repo}/upload/${data.profileRepo.branch}`}>Open upload page</GitHubLink>
            </li>
          ) : (
            <>
              <li>
                Create a public repository called <strong>{user}</strong>. GitHub shows its README on your profile.<br />
                <GitHubLink href={`https://github.com/new?name=${encodeURIComponent(user)}&visibility=public`}>Create repository</GitHubLink>
              </li>
              <li>
                Drag everything inside the folder to the upload page{ACTION_REF && ", with the hidden .github folder"}.<br />
                <GitHubLink href={`${repo}/upload`}>Open upload page</GitHubLink>
              </li>
            </>
          )}
          <li>Press “Commit changes”.</li>
        </ol>
        <p className="text-sm text-muted-foreground">
          {ACTION_REF ? "The numbers update every day." : "The numbers are from today."} To edit this page later, open its {CONFIG_FILE} here.{" "}
          <button type="button" onClick={() => downloadZip(config, data)} className="text-guide hover:underline">Download again</button>
        </p>
      </DialogContent>
    </Dialog>
  );
}
