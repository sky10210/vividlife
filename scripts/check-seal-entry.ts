import { mkdtemp, readFile, rm, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { decryptBytes } from "../src/gate/crypto.ts";
import { GATE_PASSWORD } from "./gate-secret.ts";
import { SEAL_MARKER, sealDist } from "./seal-lib.ts";

declare const __REPO_ROOT__: string;

const dist = await mkdtemp(join(tmpdir(), "vividlife-seal-"));
try {
  await mkdir(join(dist, "assets"));
  await mkdir(join(dist, "teacher-resources"));
  await writeFile(join(dist, "assets", "app.js"), `var lesson = ${JSON.stringify(SEAL_MARKER)};`);
  await writeFile(join(dist, "assets", "app.css"), "@font-face{font-family:Poppins;src:url(/assets/poppins.woff2)}");
  await writeFile(join(dist, "teacher-resources", "VL-LIFE-001-teacher-companion.pptx"), Buffer.from(SEAL_MARKER));
  await writeFile(join(dist, "index.html"), "<html></html>");
  const mixed = GATE_PASSWORD[0] + GATE_PASSWORD.slice(1).toLowerCase();
  await sealDist(dist, mixed, __REPO_ROOT__);
  const box = JSON.parse(await readFile(join(dist, "gate-payload.json"), "utf8"));
  const plain = JSON.parse(new TextDecoder().decode(await decryptBytes(`  ${GATE_PASSWORD.toLowerCase()}  `, box)));
  if (!plain.js.includes(SEAL_MARKER) || !plain.css.includes("@font-face")) throw new Error("sealed payload did not round-trip");
  const deck = Buffer.from(plain.deck, "base64").toString("utf8");
  if (deck !== SEAL_MARKER) throw new Error("sealed teacher deck did not round-trip");
  await decryptBytes("not-the-classroom", box).then(
    () => {
      throw new Error("wrong password opened the sealed payload");
    },
    () => undefined,
  );
  const page = await readFile(join(dist, "index.html"), "utf8");
  if (!page.includes("vividlessons") || !page.includes("encrypted")) throw new Error("gate page is missing the brand or the encryption notice");
} finally {
  await rm(dist, { recursive: true, force: true });
}
