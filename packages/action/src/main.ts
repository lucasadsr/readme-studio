import { execFileSync } from "node:child_process";
import { update } from "./update";

const input = (name: string) => process.env[`INPUT_${name.toUpperCase()}`]?.trim() ?? "";
/** Line breaks would end the workflow command, so they are escaped as GitHub expects. */
const annotate = (level: "error" | "warning", message: string) =>
  console.log(`::${level}::${message.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A")}`);

function commit(root: string, paths: string[]) {
  const git = (...args: string[]) => execFileSync("git", args, { cwd: root, stdio: ["ignore", "inherit", "inherit"] });
  git("add", "--all", "--", ...paths);
  git(
    "-c", "user.name=github-actions[bot]", "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com",
    "commit", "--quiet", "-m", "chore: update profile README", "--", ...paths,
  );
  git("push", "--quiet");
}

try {
  const root = process.env.GITHUB_WORKSPACE ?? process.cwd();
  const token = input("token");
  if (!token) throw new Error("The token is empty. If it comes from a secret, check that the secret exists in this repository.");
  const { changed, warnings } = await update({
    root, token,
    configPath: input("config") || "profile.config.json",
    includePrivate: input("include-private") === "true",
  });
  for (const warning of warnings) annotate("warning", warning);
  if (!changed.length) console.log("Everything is up to date.");
  else {
    console.log(`Updated ${changed.length} files:\n${changed.join("\n")}`);
    if (input("commit") !== "false") commit(root, changed);
  }
} catch (error) {
  annotate("error", error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
