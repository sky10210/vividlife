import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { encryptBytes, VERIFIER_TEXT } from "../src/gate/crypto.ts";
import { GATE_PASSWORD } from "./gate-secret.ts";

declare const __REPO_ROOT__: string;

const box = await encryptBytes(GATE_PASSWORD, new TextEncoder().encode(VERIFIER_TEXT));
const target = join(__REPO_ROOT__, "src/gate/verifier.ts");
await mkdir(dirname(target), { recursive: true });
await writeFile(target, `import type { SealedBox } from "./crypto";\n\nexport const verifier: SealedBox = ${JSON.stringify(box, null, 2)};\n`);
