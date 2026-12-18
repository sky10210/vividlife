import { build } from "esbuild";
import { access, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { encryptBytes, type SealedBox } from "../src/gate/crypto.ts";

export const SEAL_MARKER = "Tell a need from a want, name the opportunity cost";
const DECK_NAME = "VL-LIFE-001-teacher-companion.pptx";

function fontFaces(css: string): string {
  return [...css.matchAll(/@font-face\s*\{[^}]*\}/g)].map((match) => match[0]).join("\n");
}

function relativize(source: string): string {
  return source.replaceAll("/assets/", "assets/");
}

async function readTextFiles(dir: string, found: string[] = []): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await readTextFiles(path, found);
    else if (/\.(html|js|css)$/.test(entry.name)) found.push(await readFile(path, "utf8"));
  }
  return found;
}

export async function sealDist(distDir: string, password: string, repoRoot: string): Promise<void> {
  const assetsDir = join(distDir, "assets");
  const names = await readdir(assetsDir);
  const jsNames = names.filter((name) => name.endsWith(".js"));
  const cssNames = names.filter((name) => name.endsWith(".css"));
  if (jsNames.length !== 1 || cssNames.length !== 1) {
    throw new Error(`expected one script and one stylesheet before sealing, found scripts=${jsNames.length} styles=${cssNames.length}`);
  }
  const js = relativize(await readFile(join(assetsDir, jsNames[0]!), "utf8"));
  const css = relativize(await readFile(join(assetsDir, cssNames[0]!), "utf8"));
  if (!js.includes(SEAL_MARKER)) throw new Error("app bundle is missing the lesson text that sealing should hide");
  const deckPath = join(distDir, "teacher-resources", DECK_NAME);
  let deck = "";
  try {
    deck = (await readFile(deckPath)).toString("base64");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  const box: SealedBox = await encryptBytes(password, new TextEncoder().encode(JSON.stringify({ js, css, deck })));
  const boxJson = JSON.stringify(box);
  await writeFile(join(distDir, "gate-payload.json"), boxJson);
  await build({
    entryPoints: [join(repoRoot, "src/gate/boot.ts")],
    bundle: true,
    format: "iife",
    platform: "browser",
    minify: true,
    legalComments: "none",
    outfile: join(distDir, "gate.js"),
  });
  const gateJs = await readFile(join(distDir, "gate.js"), "utf8");
  const shell = await readFile(join(repoRoot, "src/gate/shell.html"), "utf8");
  const shellCss = await readFile(join(repoRoot, "src/gate/shell.css"), "utf8");
  if (!shell.includes("/*__SHELL_CSS__*/")) throw new Error("gate shell is missing its style slot");
  if (!shell.includes('<script type="module" src="/gate.js"></script>')) throw new Error("gate shell is missing its script slot");
  const html = shell
    .replace("/*__SHELL_CSS__*/", `${fontFaces(css)}\n${shellCss}`)
    .replace(
      '<script type="module" src="/gate.js"></script>',
      `<script id="vividlife-box" type="application/json">${boxJson}</script>\n    <script>${gateJs}</script>`,
    );
  await writeFile(join(distDir, "index.html"), html);
  await rm(join(assetsDir, jsNames[0]!));
  await rm(join(assetsDir, cssNames[0]!));
  if (deck) await rm(deckPath);
  await assertSealed(distDir, password);
}

export async function assertSealed(distDir: string, password: string): Promise<void> {
  const texts = await readTextFiles(distDir);
  const visible = texts
    .join("\n")
    .replace(/<script id="vividlife-box" type="application\/json">[\s\S]*?<\/script>/, "");
  if (visible.includes(SEAL_MARKER)) throw new Error("sealed site still contains lesson text in the clear");
  if (password && visible.toLocaleLowerCase("en-US").includes(password.trim().toLocaleLowerCase("en-US"))) {
    throw new Error("sealed site still contains the classroom password");
  }
  const payload = await readFile(join(distDir, "gate-payload.json"), "utf8");
  if (payload.includes(SEAL_MARKER)) throw new Error("sealed payload still contains lesson text in the clear");
  try {
    await access(join(distDir, "teacher-resources", DECK_NAME));
    throw new Error("teacher deck is still a plain file");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}
