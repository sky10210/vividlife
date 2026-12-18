import { join } from "node:path";
import { acceptsPassword } from "../src/gate/crypto.ts";
import { verifier } from "../src/gate/verifier.ts";
import { GATE_PASSWORD } from "./gate-secret.ts";
import { sealDist } from "./seal-lib.ts";

declare const __REPO_ROOT__: string;

const password = process.env.VIVIDLIFE_GATE || GATE_PASSWORD;
if (!(await acceptsPassword(password, verifier))) {
  throw new Error("The committed verifier does not open with the build secret. Regenerate src/gate/verifier.ts before sealing.");
}
await sealDist(join(__REPO_ROOT__, "dist"), password, __REPO_ROOT__);
