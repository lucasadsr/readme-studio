import { fileURLToPath } from "node:url";
import { build } from "esbuild";

/** Bundles everything into one file: the runner does not install dependencies. */
export async function bundle({ write = true } = {}) {
  const result = await build({
    absWorkingDir: fileURLToPath(new URL(".", import.meta.url)),
    entryPoints: ["src/main.ts"],
    outfile: "dist/index.js",
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node24",
    legalComments: "inline",
    write,
  });
  return result.outputFiles?.[0]?.text ?? "";
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await bundle();
