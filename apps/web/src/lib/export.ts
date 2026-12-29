import { type Config, configSchema, type GitHubData, render } from "@readme-studio/engine";
import { strToU8, zipSync } from "fflate";
import { ACTION_REF, buildWorkflow, WORKFLOW_FILE } from "./workflow";

export const CONFIG_FILE = "profile.config.json";

export interface Problem {
  blockId: string | null;
  /** Matches the path of the form field, such as "links.items.0.url". */
  path: string;
  message: string;
}

export function findProblems(config: Config): Problem[] {
  const result = configSchema.safeParse(config);
  if (result.success) return [];
  return result.error.issues.map((issue) => {
    const [root, index, ...rest] = issue.path;
    const block = root === "blocks" ? config.blocks[Number(index)] : undefined;
    return {
      blockId: block?.id ?? null,
      path: (block ? [block.id, ...rest] : issue.path).join("."),
      message: issue.code === "too_small" ? "Fill this in" : issue.code === "too_big" ? "This is too long" : issue.message,
    };
  });
}

/** Everything that goes to the root of the profile repository. */
export function buildFiles(config: Config, data: GitHubData, actionRef = ACTION_REF): Record<string, string> {
  const valid = configSchema.parse(config);
  const { readme, files } = render(valid, data);
  return {
    "README.md": readme, ...files,
    [CONFIG_FILE]: `${JSON.stringify(valid, null, 2)}\n`,
    ...(actionRef && { [WORKFLOW_FILE]: buildWorkflow(valid.username, actionRef) }),
  };
}

export function buildZip(config: Config, data: GitHubData, actionRef = ACTION_REF): Uint8Array<ArrayBuffer> {
  const files = Object.entries(buildFiles(config, data, actionRef)).map(([path, content]) => [path, strToU8(content)] as const);
  return new Uint8Array(zipSync(Object.fromEntries(files)));
}

export const zipName = (config: Config) => `${config.username}-readme.zip`;

export function downloadZip(config: Config, data: GitHubData) {
  const url = URL.createObjectURL(new Blob([buildZip(config, data)], { type: "application/zip" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = zipName(config);
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
