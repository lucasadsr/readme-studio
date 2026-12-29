import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { configSchema, fetchGitHubData, mergeReadme, render, usedAssets } from "@readme-studio/engine";

const README = "README.md";

export interface UpdateOptions {
  /** Folder of the profile repository. */
  root: string;
  configPath: string;
  token: string;
  includePrivate?: boolean;
  fetch?: typeof fetch;
  now?: Date;
}

export interface UpdateResult {
  /** Paths that were written or deleted. */
  changed: string[];
  warnings: string[];
}

const read = (path: string) =>
  readFile(path, "utf8").catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
/** Git may check files out with Windows line endings. That alone is not a change. */
const unix = (text: string) => text.replaceAll("\r\n", "\n");

/** Redraws the cards. Nothing is written unless the config is valid and GitHub answered. */
export async function update(options: UpdateOptions): Promise<UpdateResult> {
  const { root, configPath, token, includePrivate, fetch, now } = options;
  const source = await read(join(root, configPath));
  if (source === null) throw new Error(`${configPath} was not found. Export it from README Studio and add it to this repository.`);
  let json: unknown;
  try {
    json = JSON.parse(source);
  } catch {
    throw new Error(`${configPath} is not valid JSON.`);
  }
  const parsed = configSchema.safeParse(json);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join(".") || "file"}: ${i.message}`);
    throw new Error(`${configPath} has problems. ${problems.join("; ")}`);
  }

  const data = await fetchGitHubData(parsed.data.username, { token, includePrivate, details: false, fetch, now });
  const { readme, files } = render(parsed.data, data);

  const changed: string[] = [];
  const warnings: string[] = [];
  const save = async (path: string, content: string) => {
    const current = await read(join(root, path));
    if (current !== null && unix(current) === content) return;
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), content);
    changed.push(path);
  };

  for (const [path, content] of Object.entries(files)) await save(path, content);

  const current = await read(join(root, README));
  if (current === null) {
    await save(README, readme);
  } else {
    const merged = mergeReadme(unix(current), readme);
    if (merged === null) {
      warnings.push(`${README} has no readme-studio markers, so only the cards were updated. Export it again to get them.`);
    } else {
      await save(README, merged);
      // Cards of blocks that left the page. Only files the old README itself used are deleted.
      for (const path of usedAssets(current)) {
        if (path in files || (await read(join(root, path))) === null) continue;
        await rm(join(root, path));
        changed.push(path);
      }
    }
  }
  return { changed, warnings };
}
