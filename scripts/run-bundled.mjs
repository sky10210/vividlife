import { build } from "esbuild";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = dirname(here);
const entry = process.argv[2];
if (!entry) throw new Error("missing entry");
await mkdir(join(repoRoot, "node_modules/.cache"), { recursive: true });
const dir = await mkdtemp(join(repoRoot, "node_modules/.cache/vividlife-tool-"));
const outfile = join(dir, "run.mjs");
try {
  await build({
    entryPoints: [join(here, entry)],
    bundle: true,
    platform: "node",
    format: "esm",
    outfile,
    packages: "external",
    define: { __REPO_ROOT__: JSON.stringify(repoRoot) },
  });
  await import(pathToFileURL(outfile).href);
} finally {
  await rm(dir, { recursive: true, force: true });
}
