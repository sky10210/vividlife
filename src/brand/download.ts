import { certificateFacts, reportFilename } from "./certificateFacts";
import type { GameState } from "../sim/types";

export async function downloadCertificate(state: GameState): Promise<void> {
  const facts = certificateFacts(state);
  if (!state.certificateId) throw new Error("The certificate is issued when the assigned work is complete.");
  const [{ buildCertificatePdf }, { loadPdfAssets }] = await Promise.all([import("./certificatePdf"), import("./assets")]);
  const bytes = await buildCertificatePdf(state, await loadPdfAssets());
  saveBytes(bytes, facts.filename, "application/pdf");
}

export async function downloadReport(state: GameState): Promise<void> {
  const [{ buildReportPdf }, { loadPdfAssets }] = await Promise.all([import("./reportPdf"), import("./assets")]);
  const bytes = await buildReportPdf(state, await loadPdfAssets());
  saveBytes(bytes, reportFilename(state.profile.firstName, state.profile.lastName), "application/pdf");
}

export function saveBytes(bytes: Uint8Array, filename: string, mime: string): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
